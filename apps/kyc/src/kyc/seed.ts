import { MemoryAuditSink, setAuditSink } from "@platform/sdk/audit";
import { revealField } from "@platform/sdk/sensitive";
import type { CurrentUser } from "@platform/sdk/types";
import { db } from "@/lib/db";
import { APP_ID, approveCase, proposeCase, RECORD_TYPE, rejectCase, requestInfo, secondApproveCase } from "./service";

const ANALYST = ["kyc:view", "kyc:approve", "kyc:reject", "kyc:propose", "kyc:request_info"];
const GRANTS: Record<string, string[]> = {
  analyst: ANALYST,
  approver: [...ANALYST, "kyc:second_approve", "kyc:reveal"],
  admin: ["kyc:view"],
};
const person = (id: string, name: string, role: string): CurrentUser => ({
  id: `seed-${id}`, name, email: `${id}@example.com`, role, permissions: GRANTS[role],
});
/** Stand-ins for the demo people, used by the seed and the tests. Real users come from WorkOS. */
export const SAMPLE_USERS = {
  ana: person("ana", "Ana Analyst", "analyst"),
  ben: person("ben", "Ben Analyst", "analyst"),
  priya: person("priya", "Priya Approver", "approver"),
  omar: person("omar", "Omar Approver", "approver"),
  ada: person("ada", "Ada Admin", "admin"),
};

// All fake: name, government ID number, date of birth, country, risk level.
const rows: [string, string, string, string, string][] = [
  ["Maya Patel", "IN-TEST-4410-2291", "1988-03-14", "India", "low"],
  ["Viktor Sokolov", "CY-TEST-K0098213", "1975-11-02", "Cyprus", "high"],
  ["Sofia Rossi", "IT-TEST-RSSSFO91A41", "1991-01-01", "Italy", "medium"],
  ["Noah Kim", "KR-TEST-880512-100", "1988-05-12", "South Korea", "high"],
  ["Emma Dubois", "FR-TEST-2940675123", "1994-06-27", "France", "low"],
  ["Lucas Silva", "BR-TEST-390.533.447", "1983-09-30", "Brazil", "medium"],
  ["Olivia Chen", "SG-TEST-S8412345D", "1984-12-19", "Singapore", "low"],
  ["Ethan Müller", "DE-TEST-L01X00T47", "1969-04-08", "Germany", "high"],
  ["Ava Johnson", "US-TEST-000-12-3456", "1997-07-21", "United States", "low"],
  ["Mateo García", "MX-TEST-GAMM800101", "1980-01-01", "Mexico", "medium"],
  ["Zoe Nakamura", "JP-TEST-TK4471902", "1992-10-05", "Japan", "low"],
  ["Farid Haddad", "AE-TEST-784-1979-55", "1979-02-17", "United Arab Emirates", "high"],
];

export async function seedCases() {
  await db.approvalRequest.deleteMany();
  await db.kycCase.deleteMany();
  const base = new Date("2026-11-01T12:00:00Z").getTime();
  for (let i = 0; i < rows.length; i++) {
    const [customerName, governmentId, dateOfBirth, country, riskLevel] = rows[i];
    await db.kycCase.create({
      data: {
        id: `KYC-${2001 + i}`,
        customerName,
        governmentId,
        dateOfBirth,
        country,
        riskLevel,
        createdAt: new Date(base + (rows.length - i) * 3600000),
      },
    });
  }
}

/**
 * Sample history for the demo. Every step runs through the same rule-checked
 * service functions the UI uses, with a backdated timestamp. The audit events
 * are captured in memory and returned; the platform's seed imports them.
 * KYC-2001 (low) and KYC-2002 (high) are left pending for a live walkthrough.
 */
export async function seedCaseHistory() {
  const sink = new MemoryAuditSink();
  setAuditSink(sink);
  const u = (id: keyof typeof SAMPLE_USERS) => SAMPLE_USERS[id];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const at = (daysAgo: number, hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return new Date(today.getTime() - daysAgo * 86400000 + (h * 60 + m) * 60000);
  };
  const reveal = (who: keyof typeof SAMPLE_USERS, id: string, field: "governmentId" | "dateOfBirth", when: Date) =>
    revealField({
      user: u(who), app: APP_ID, recordType: RECORD_TYPE, recordId: id, field, at: when,
      load: async () => (await db.kycCase.findUnique({ where: { id } }))?.[field] ?? null,
    });

  await approveCase(u("ana"), "KYC-2003", "ID card and proof of address match the application", at(6, "09:10"));
  await proposeCase(u("ana"), "KYC-2004", "Source of funds letter from the employer checks out", at(6, "09:25"));
  await reveal("omar", "KYC-2004", "governmentId", at(6, "11:44"));
  await secondApproveCase(u("omar"), "KYC-2004", "ID number matches the registry extract; approved", at(6, "11:52"));

  await requestInfo(u("ben"), "KYC-2006", "Proof of address is older than three months; asked for a recent one", at(5, "10:12"));
  await rejectCase(u("ben"), "KYC-2007", "Document photo does not match the selfie check", at(5, "10:30"));

  await proposeCase(u("priya"), "KYC-2008", "Company ownership documents look complete", at(4, "14:08"));
  await reveal("omar", "KYC-2008", "dateOfBirth", at(4, "16:20"));
  await rejectCase(u("omar"), "KYC-2008", "Date of birth matches a sanctions list entry; rejected", at(4, "16:31"));

  await approveCase(u("ana"), "KYC-2006", "New utility bill received and verified", at(3, "09:20"));
  await requestInfo(u("ana"), "KYC-2010", "Passport scan is unreadable; asked for a new copy", at(2, "13:00"));
  await proposeCase(u("ben"), "KYC-2012", "Wealth statement provided by the customer's bank", at(2, "13:20"));
  await approveCase(u("priya"), "KYC-2009", "All documents verified against the issuing authority", at(1, "15:45"));
  return sink.events;
}
