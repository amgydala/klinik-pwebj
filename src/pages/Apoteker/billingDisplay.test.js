import {
  getBillingDoctorName,
  getBillingPatientName,
  sortBillingsNewestFirst,
} from "./billingDisplay";

test("gets patient and doctor names from populated appointment data", () => {
  const billing = {
    appointment_id: {
      patient: { user: { name: "Dina" } },
      doctor: { user: { name: "dr. Budi" } },
    },
  };

  expect(getBillingPatientName(billing)).toBe("Dina");
  expect(getBillingDoctorName(billing)).toBe("dr. Budi");
});

test("sorts billings newest first and puts missing dates last", () => {
  const billings = [
    { id: "older", created_at: "2026-01-01" },
    { id: "newer", created_at: "2026-02-01" },
    { id: "undated" },
  ];

  expect(sortBillingsNewestFirst(billings).map((billing) => billing.id)).toEqual([
    "newer",
    "older",
    "undated",
  ]);
});
