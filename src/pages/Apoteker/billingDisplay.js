const getAppointment = (billing) =>
  billing.appointment ||
  (typeof billing.appointment_id === "object" ? billing.appointment_id : {}) ||
  {};

const firstName = (...values) =>
  values.find((value) => typeof value === "string" && value.trim())?.trim() || "—";

export const getBillingPatientName = (billing) => {
  const appointment = getAppointment(billing);
  return firstName(
    billing.patient?.name,
    billing.patient?.user?.name,
    billing.patient_id?.name,
    billing.patient_id?.user?.name,
    appointment.patient?.name,
    appointment.patient?.user?.name,
    appointment.patient_id?.name,
    appointment.patient_id?.user?.name,
    billing.patient_name,
    appointment.patient_name
  );
};

export const getBillingDoctorName = (billing) => {
  const appointment = getAppointment(billing);
  return firstName(
    billing.doctor?.name,
    billing.doctor?.user?.name,
    billing.doctor_id?.name,
    billing.doctor_id?.user?.name,
    appointment.doctor?.name,
    appointment.doctor?.user?.name,
    appointment.doctor_id?.name,
    appointment.doctor_id?.user?.name,
    billing.doctor_name,
    appointment.doctor_name
  );
};

export const getBillingDate = (billing) =>
  billing.created_at ||
  billing.createdAt ||
  billing.date ||
  billing.appointment_date ||
  billing.schedule?.schedule_date ||
  billing.appointment?.appointment_date ||
  billing.appointment?.date ||
  billing.appointment_id?.appointment_date ||
  billing.appointment_id?.date ||
  billing.updated_at;

export const formatBillingDate = (billing) => {
  const value = getBillingDate(billing);
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("id-ID");
};

export const sortBillingsNewestFirst = (billings) =>
  [...billings].sort((a, b) => {
    const dateA = new Date(getBillingDate(a) || 0).getTime();
    const dateB = new Date(getBillingDate(b) || 0).getTime();
    return (Number.isNaN(dateB) ? 0 : dateB) - (Number.isNaN(dateA) ? 0 : dateA);
  });
