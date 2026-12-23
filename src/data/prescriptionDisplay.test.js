import { getPrescriptionMedicineName } from "./prescriptionDisplay";

test("uses the name from an embedded medicine relation", () => {
  expect(
    getPrescriptionMedicineName({ medicine: { name: "Paracetamol 500 mg" } })
  ).toBe("Paracetamol 500 mg");
});

test("resolves a numeric prescription ID against string catalog IDs", () => {
  expect(
    getPrescriptionMedicineName(
      { medicine_id: 24 },
      [{ id: "24", name: "Amoxicillin 250 mg" }]
    )
  ).toBe("Amoxicillin 250 mg");
});

test("reports when a prescription has no matching medicine name", () => {
  expect(
    getPrescriptionMedicineName({ medicine_id: 24 }, [])
  ).toBe("Nama obat tidak tersedia");
});