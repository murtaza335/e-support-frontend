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
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 w-full cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-900 flex-1 line-clamp-2">{ticket.title}</h3>
        <span className="text-xs text-gray-400 ml-2 flex-shrink-0">{ticket.timeAgo}</span>
      </div>

      {/* Meta Info */}
      <div className="space-y-2 text-xs">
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

interface KanbanColumnProps {
  title: string;
  tickets: Ticket[];
  columnId?: string;
}

export const KanbanColumn = ({ title, tickets, columnId }: KanbanColumnProps) => {
  return (
    <div className="flex flex-col bg-gray-50 rounded-lg p-4 w-80 min-h-96">
      {/* Column Header */}
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        <p className="text-sm text-gray-500">{tickets.length} tickets</p>
      </div>

      {/* Tickets Container */}
      <div
        className="flex-1 overflow-y-auto space-y-3 pr-2"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#d1d5db #f3f4f6'
        }}
      >
        {tickets.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-gray-400">
            <p className="text-sm">No tickets</p>
          </div>
        ) : (
          tickets.map((ticket) => (
            <div key={ticket.id} draggable className="cursor-move">
              <TicketCard ticket={ticket} />
            </div>
          ))
        )}
      </div>
    </div>
  );
};
