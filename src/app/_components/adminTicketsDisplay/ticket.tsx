interface Ticket {
  id: string;
  title: string;
  assignee: string;
  raisedBy: string;
  dueDate: string;
  timeAgo: string;
}

interface TicketCardProps {
  ticket: Ticket;
}

export const TicketCard = ({ ticket }: TicketCardProps) => {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 w-full max-w-sm">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-900 flex-1">{ticket.title}</h3>
        <span className="text-xs text-gray-400">{ticket.timeAgo}</span>
      </div>

      {/* Meta Info */}
      <div className="flex items-center gap-4 text-xs text-gray-600">
        <div>
          <p className="text-gray-500 mb-1">assignee</p>
          <p className="font-medium text-gray-900">{ticket.assignee}</p>
        </div>
        <div>
          <p className="text-gray-500 mb-1">raised by</p>
          <p className="font-medium text-gray-900">{ticket.raisedBy}</p>
        </div>
        <div>
          <p className="text-gray-500 mb-1">due</p>
          <p className="font-medium text-gray-900">{ticket.dueDate}</p>
        </div>
      </div>
    </div>
  );
};