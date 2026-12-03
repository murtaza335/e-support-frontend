import { ComplaintScreen, NotFoundState } from "~/features/complaints/detail/ComplaintScreen";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Anything but a plain number can never be a complaint: same message as a missing one.
  return /^\d+$/.test(id) ? <ComplaintScreen id={id} /> : <NotFoundState />;
}
