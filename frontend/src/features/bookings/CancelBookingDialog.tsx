import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { useCancelBooking } from "../../hooks/useBookings";
import { errorMessage } from "../../lib/api";
import { formatWeekdayDateTime } from "../../lib/format";
import { toast } from "../../store/ui";

export type CancelTarget = { bookingId: string; className: string; startsAt: string };

type Props = { target: CancelTarget | null; onClose: () => void };

export function CancelBookingDialog({ target, onClose }: Props) {
  const cancel = useCancelBooking();

  async function onConfirm() {
    if (!target) return;
    try {
      await cancel.mutateAsync(target.bookingId);
      toast.success("Your booking was canceled.");
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
      onClose();
    }
  }

  return (
    <Modal
      open={!!target}
      onClose={onClose}
      title="Cancel this booking?"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep my spot
          </Button>
          <Button variant="danger" loading={cancel.isPending} onClick={onConfirm}>
            Cancel booking
          </Button>
        </>
      }
    >
      {target && (
        <p>
          {target.className} on {formatWeekdayDateTime(target.startsAt)}. Your spot goes to the next
          person on the waitlist. Bookings can be canceled up to 2 hours before the class starts.
        </p>
      )}
    </Modal>
  );
}
