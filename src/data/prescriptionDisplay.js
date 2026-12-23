const getId = (value) => {
  if (value && typeof value === "object") return value.id ?? value._id ?? "";
  return value ?? "";
};

const getName = (value) =>
  value && typeof value === "object" ? value.name || value.nama || "" : "";

export const getPrescriptionMedicineName = (prescription, medicines = []) => {
  const embeddedName =
    getName(prescription?.medicine) ||
    getName(prescription?.medicine_id) ||
    getName(prescription?.medicine_data) ||
    getName(prescription?.drug) ||
    (typeof prescription?.medicine_name === "string" &&
      prescription.medicine_name) ||
    (typeof prescription?.name === "string" && prescription.name);

  if (embeddedName) return embeddedName;

  const medicineReference =
    prescription?.medicine_id ??
    prescription?.medicineId ??
    prescription?.medicine;
  const medicineId = getId(medicineReference);
  if (!medicineId) return "Nama obat tidak tersedia";

  const medicine = medicines.find(
    (item) => String(getId(item)) === String(medicineId),
  );
  return getName(medicine) || "Nama obat tidak tersedia";
};
