import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { LogOut, Calendar, Sparkles, Clock, CheckCircle2, Repeat, Settings, Trash2, List, CalendarDays, AlertCircle } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { parseNaturalLanguage, generateClarificationPrompt } from '@/lib/nlp-parser';
import { CalendarWeekView } from '@/components/CalendarWeekView';
import { createEvent, getEvents, updateEvent, deleteEvent as dbDeleteEvent, createHabit, getHabits } from '@/lib/database';

interface Event {
  id: string;
  title: string;
  time: string;
  day: string;
  created: Date;
  type: 'event' | 'habit';
  synced: boolean;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [naturalInput, setNaturalInput] = useState('');
  const [events, setEvents] = useState<Event[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [needsClarification, setNeedsClarification] = useState(false);
  const [clarificationPrompt, setClarificationPrompt] = useState('');
  const [pendingEvent, setPendingEvent] = useState<any>(null);
  const [clarificationDate, setClarificationDate] = useState('');
  const [clarificationTime, setClarificationTime] = useState('');
  
  const [viewMode, setViewMode] = useState<'list' | 'week'>('list');

  useEffect(() => {
    if (user) {
      loadEvents();
    }
  }, [user]);

  const loadEvents = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const [dbEvents, dbHabits] = await Promise.all([
        getEvents(user.id),
        getHabits(user.id),
      ]);

      const mappedEvents: Event[] = [
        ...dbEvents.map(e => ({
          id: e.id,
          title: e.title,
          time: e.event_time || 'Anytime',
          day: formatDateToDay(e.event_date),
          created: new Date(e.created_at),
          type: 'event' as const,
          synced: e.synced,
        })),
        ...dbHabits.map(h => ({
          id: h.id,
          title: h.name,
          time: 'Recurring',
          day: h.frequency.charAt(0).toUpperCase() + h.frequency.slice(1),
          created: new Date(h.created_at),
          type: 'habit' as const,
          synced: true,
        })),
      ];

      setEvents(mappedEvents.sort((a, b) => b.created.getTime() - a.created.getTime()));
    } catch (error) {
      console.error('Error loading events:', error);
      toast({
        title: "Error loading events",
        description: "Failed to load your schedule. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatDateToDay = (dateStr: string): string => {
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[date.getDay()];
  };

  const parseDateString = (dateStr: string): string => {
    const today = new Date();
    
    if (dateStr.toLowerCase() === 'today') {
      return today.toISOString().split('T')[0];
    }
    
    if (dateStr.toLowerCase() === 'tomorrow') {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return tomorrow.toISOString().split('T')[0];
    }

    const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayIndex = weekdays.findIndex(d => dateStr.toLowerCase().includes(d));
    
    if (dayIndex !== -1) {
      const targetDate = new Date(today);
      const currentDay = today.getDay();
      const daysUntilTarget = (dayIndex - currentDay + 7) % 7 || 7;
      targetDate.setDate(today.getDate() + daysUntilTarget);
      return targetDate.toISOString().split('T')[0];
    }

    return today.toISOString().split('T')[0];
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!naturalInput.trim() || !user) return;

    setIsProcessing(true);
    
    await new Promise(resolve => setTimeout(resolve, 400));
    
    const result = parseNaturalLanguage(naturalInput);
    
    if (result.needsClarification && !result.parsed.isHabit) {
      const prompt = generateClarificationPrompt(result.missingFields, result.parsed.title);
      setClarificationPrompt(prompt);
      setPendingEvent(result.parsed);
      setNeedsClarification(true);
      setIsProcessing(false);
      
      toast({
        title: "Need more details",
        description: prompt,
        variant: "default",
      });
      return;
    }
    
    await createEventFromParsed(result.parsed);
    setNaturalInput('');
    setIsProcessing(false);
  };

  const handleClarificationSubmit = async () => {
    if (!pendingEvent) return;
    
    const updatedEvent = {
      ...pendingEvent,
      date: clarificationDate || pendingEvent.date,
      time: clarificationTime || pendingEvent.time,
    };
    
    await createEventFromParsed(updatedEvent);
    
    setNeedsClarification(false);
    setClarificationPrompt('');
    setPendingEvent(null);
    setClarificationDate('');
    setClarificationTime('');
    setNaturalInput('');
  };

  const createEventFromParsed = async (parsed: any) => {
    if (!user) return;

    try {
      if (parsed.isHabit) {
        const habit = await createHabit({
          user_id: user.id,
          name: parsed.title,
          frequency: 'daily',
          is_active: true,
        });

        const newEvent: Event = {
          id: habit.id,
          title: habit.name,
          time: 'Recurring',
          day: 'Daily',
          created: new Date(habit.created_at),
          type: 'habit',
          synced: true,
        };

        setEvents(prev => [newEvent, ...prev]);
        
        toast({
          title: "Habit created!",
          description: `"${habit.name}" has been added to your recurring habits.`,
        });
      } else {
        const eventDate = parsed.date ? parseDateString(parsed.date) : new Date().toISOString().split('T')[0];

        const eventData = {
          user_id: user.id,
          title: parsed.title,
          event_date: eventDate,
          event_time: parsed.time || null,
          is_all_day: !parsed.time,
          synced: false,
        };

        console.log('Creating event with data:', eventData);

        const event = await createEvent(eventData);

        const newEvent: Event = {
          id: event.id,
          title: event.title,
          time: event.event_time || 'Anytime',
          day: formatDateToDay(event.event_date),
          created: new Date(event.created_at),
          type: 'event',
          synced: event.synced,
        };

        setEvents(prev => [newEvent, ...prev]);
        
        toast({
          title: "Event created!",
          description: `"${event.title}" scheduled for ${formatDateToDay(event.event_date)}${event.event_time ? ` at ${event.event_time}` : ''}.`,
        });

        setTimeout(async () => {
          await syncEventToCalendar(event.id);
        }, 1000);
      }
    } catch (error: any) {
      console.error('Error creating event:', error);
      const errorMessage = error?.message || error?.error_description || 'Failed to create event. Please try again.';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const syncEventToCalendar = async (eventId: string) => {
    try {
      await updateEvent(eventId, { synced: true });
      
      setEvents(prev => prev.map(event => 
        event.id === eventId ? { ...event, synced: true } : event
      ));

      toast({
        title: "Synced to calendar",
        description: "Event has been marked as synced.",
      });
    } catch (error) {
      console.error('Error syncing event:', error);
    }
  };

  const toggleEventType = (eventId: string) => {
    toast({
      title: "Feature coming soon",
      description: "Converting between events and habits will be available soon.",
    });
  };

  const deleteEventHandler = async (eventId: string) => {
    try {
      await dbDeleteEvent(eventId);
      setEvents(prev => prev.filter(event => event.id !== eventId));
      
      toast({
        title: "Event deleted",
        description: "The event has been removed from your schedule.",
      });
    } catch (error) {
      console.error('Error deleting event:', error);
      toast({
        title: "Error",
        description: "Failed to delete event. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold gradient-text">LoopTask</h1>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              Welcome, <span className="font-medium text-foreground">{user?.name}</span>
            </span>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/settings">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Your Schedule</h2>
          <p className="text-muted-foreground">
            Type naturally - like "Gym at 6am on Monday" or "Team meeting every Tuesday at 2pm"
          </p>
        </div>

        <Card className="mb-8 border-2 shadow-lg">
          <CardHeader className="gradient-primary text-white">
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Quick Add - Natural Language Input
            </CardTitle>
            <CardDescription className="text-white/90">
              Just describe what you want to schedule, and we'll handle the rest
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <form onSubmit={handleCreateEvent} className="flex gap-2">
              <Input
                placeholder="e.g., Gym at 6am on Monday, Coffee with Sarah tomorrow at 3pm, Daily standup every weekday at 9am..."
                value={naturalInput}
                onChange={(e) => setNaturalInput(e.target.value)}
                disabled={isProcessing}
                className="flex-1"
              />
              <Button type="submit" disabled={isProcessing || !naturalInput.trim()}>
                {isProcessing ? 'Processing...' : 'Add'}
              </Button>
            </form>
            
            {needsClarification && (
              <Card className="border-orange-200 bg-orange-50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2 text-orange-900">
                    <AlertCircle className="h-4 w-4" />
                    Missing Information
                  </CardTitle>
                  <CardDescription className="text-orange-700">
                    {clarificationPrompt}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="clarification-date">Date (optional)</Label>
                      <Input
                        id="clarification-date"
                        placeholder="e.g., Tomorrow, Monday"
                        value={clarificationDate}
                        onChange={(e) => setClarificationDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clarification-time">Time (optional)</Label>
                      <Input
                        id="clarification-time"
                        placeholder="e.g., 2pm, 14:30"
                        value={clarificationTime}
                        onChange={(e) => setClarificationTime(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleClarificationSubmit} className="flex-1">
                      Create Event
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setNeedsClarification(false);
                        setPendingEvent(null);
                        setClarificationDate('');
                        setClarificationTime('');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-primary" />
                <span>Smart time detection</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-primary" />
                <span>Date & day parsing</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-primary" />
                <span>Auto calendar sync</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Your Events {isLoading && <span className="text-sm text-muted-foreground">(loading...)</span>}
            </h3>
            <div className="inline-flex items-center rounded-md bg-muted p-1">
              <Button
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="flex items-center gap-2"
              >
                <List className="h-4 w-4" />
                List
              </Button>
              <Button
                variant={viewMode === 'week' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('week')}
                className="flex items-center gap-2"
              >
                <CalendarDays className="h-4 w-4" />
                Week
              </Button>
            </div>
          </div>

          {viewMode === 'list' ? (
            <div className="space-y-3">
              {events.length === 0 && !isLoading ? (
                <Card className="border-dashed border-2">
                  <CardContent className="py-12 text-center">
                    <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="font-semibold text-lg mb-2">No events yet</h3>
                    <p className="text-muted-foreground text-sm">
                      Start by creating your first event using natural language above
                    </p>
                  </CardContent>
                </Card>
              ) : (
                events.map((event) => (
                  <Card key={event.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-lg flex-shrink-0 ${event.type === 'habit' ? 'bg-purple-100' : 'bg-blue-100'}`}>
                          {event.type === 'habit' ? (
                            <Repeat className="h-5 w-5 text-purple-600" />
                          ) : (
                            <Clock className="h-5 w-5 text-blue-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h4 className="font-semibold">{event.title}</h4>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleEventType(event.id)}
                                title={event.type === 'habit' ? 'Convert to one-time event' : 'Mark as recurring habit'}
                              >
                                <Repeat className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteEventHandler(event.id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 text-sm">
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {event.day}
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {event.time}
                            </div>
                            <Badge variant={event.type === 'habit' ? 'default' : 'secondary'}>
                              {event.type === 'habit' ? 'Recurring Habit' : 'One-time Event'}
                            </Badge>
                            {event.synced ? (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Synced to Calendar
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                                <Clock className="h-3 w-3 mr-1" />
                                Syncing...
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          ) : (
            <CalendarWeekView events={events} />
          )}
        </div>
      </main>
    </div>
  );
}
