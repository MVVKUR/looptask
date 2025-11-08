import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Repeat } from 'lucide-react';

interface Event {
  id: string;
  title: string;
  time: string;
  day: string;
  type: 'event' | 'habit';
  synced: boolean;
}

interface CalendarWeekViewProps {
  events: Event[];
}

export function CalendarWeekView({ events }: CalendarWeekViewProps) {
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  const getEventsForDay = (day: string) => {
    return events.filter(event => 
      event.day.toLowerCase() === day.toLowerCase() || 
      event.day === 'Today' || 
      event.day === 'Tomorrow'
    );
  };

  const hours = Array.from({ length: 14 }, (_, i) => i + 6);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
        {daysOfWeek.map(day => {
          const dayEvents = getEventsForDay(day);
          return (
            <Card key={day} className="min-h-[200px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">
                  {day.slice(0, 3)}
                </CardTitle>
                <div className="text-xs text-muted-foreground">
                  {dayEvents.length} {dayEvents.length === 1 ? 'event' : 'events'}
                </div>
              </CardHeader>
              <CardContent className="space-y-2 p-3 pt-0">
                {dayEvents.length === 0 ? (
                  <div className="text-xs text-muted-foreground italic text-center py-4">
                    No events
                  </div>
                ) : (
                  dayEvents.map(event => (
                    <div
                      key={event.id}
                      className={`p-2 rounded-md text-xs ${
                        event.type === 'habit' 
                          ? 'bg-purple-50 border border-purple-200' 
                          : 'bg-blue-50 border border-blue-200'
                      }`}
                    >
                      <div className="flex items-start gap-1 mb-1">
                        {event.type === 'habit' ? (
                          <Repeat className="h-3 w-3 text-purple-600 flex-shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="h-3 w-3 text-blue-600 flex-shrink-0 mt-0.5" />
                        )}
                        <span className="font-medium line-clamp-2">{event.title}</span>
                      </div>
                      {event.time && event.time !== 'Anytime' && (
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" />
                          {event.time}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Agenda View</CardTitle>
        </CardHeader>
        <CardContent className="p-3 space-y-1 max-h-[300px] overflow-y-auto">
          {events.length === 0 ? (
            <div className="text-sm text-muted-foreground italic text-center py-4">
              No upcoming events
            </div>
          ) : (
            events.map(event => (
              <div key={event.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-md">
                <div className="flex-shrink-0 w-16 text-xs font-medium text-muted-foreground">
                  {event.time && event.time !== 'Anytime' ? event.time : 'All day'}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{event.title}</span>
                    <Badge variant={event.type === 'habit' ? 'default' : 'secondary'} className="text-xs">
                      {event.type === 'habit' ? 'Habit' : 'Event'}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">{event.day}</div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
