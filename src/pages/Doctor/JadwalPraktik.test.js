import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import JadwalPraktik from "./JadwalPraktik";
import {
  createDoctorSchedule,
  deactivateDoctorSchedule,
  getCurrentUser,
  getDoctorSchedules,
  updateDoctorSchedule,
} from "../../data/authService";

jest.mock("../../data/authService", () => ({
  createDoctorSchedule: jest.fn(),
  deactivateDoctorSchedule: jest.fn(),
  getCurrentUser: jest.fn(),
  getDoctorSchedules: jest.fn(),
  updateDoctorSchedule: jest.fn(),
}));

jest.mock("../../components/Sidebar", () => () => null);
jest.mock("../../components/Header", () => () => null);

const renderPage = () => render(<JadwalPraktik />);

beforeEach(() => {
  jest.clearAllMocks();
  getCurrentUser.mockReturnValue({
    name: "Doctor Test",
    doctor_profile: { id: "doctor-1" },
  });
});

test("shows past schedules as completed and removes their edit action", async () => {
  getDoctorSchedules.mockResolvedValue([
    {
      id: "past-schedule",
      schedule_date: "2026-11-30",
      start_time: "08:00",
      end_time: "12:00",
      quota: 10,
      is_active: false,
    },
    {
      id: "future-schedule",
      schedule_date: "2099-12-31",
      start_time: "08:00",
      end_time: "12:00",
      quota: 10,
      is_active: true,
    },
  ]);

  renderPage();

  const pastRow = await screen.findByRole("row", { name: /2026-11-30/ });
  expect(within(pastRow).getByText("Selesai")).toBeInTheDocument();
  expect(within(pastRow).queryByRole("button", { name: "Ubah" })).not.toBeInTheDocument();
  expect(within(pastRow).getByText("Tidak dapat diubah")).toBeInTheDocument();

  const futureRow = screen.getByRole("row", { name: /2099-12-31/ });
  expect(within(futureRow).getByRole("button", { name: "Ubah" })).toBeEnabled();
});

test("active schedule can be edited and saves the changed quota", async () => {
  getDoctorSchedules.mockResolvedValue([
    {
      id: "future-schedule",
      schedule_date: "2099-12-31",
      start_time: "08:00",
      end_time: "12:00",
      quota: 10,
      is_active: true,
    },
  ]);
  updateDoctorSchedule.mockResolvedValue({});

  renderPage();

  const row = await screen.findByRole("row", { name: /2099-12-31/ });
  fireEvent.click(within(row).getByRole("button", { name: "Ubah" }));
  fireEvent.change(screen.getByLabelText("Kuota pasien"), {
    target: { value: "15" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));

  await waitFor(() => {
    expect(updateDoctorSchedule).toHaveBeenCalledWith("future-schedule", {
      start_time: "08:00",
      end_time: "12:00",
      quota: 15,
    });
  });
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Jadwal berhasil diperbarui."
  );
  expect(createDoctorSchedule).not.toHaveBeenCalled();
  expect(deactivateDoctorSchedule).not.toHaveBeenCalled();
});
