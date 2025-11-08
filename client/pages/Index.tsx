import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Sparkles, Repeat, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function Index() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
      <nav className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold gradient-text">LoopTask</h1>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link to="/login">Sign In</Link>
            </Button>
            <Button className="gradient-primary" asChild>
              <Link to="/register">Get Started</Link>
            </Button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-16 max-w-6xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-full mb-6">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-primary">Natural Language Scheduling</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            Schedule Anything with
            <br />
            <span className="gradient-text">Just Your Words</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Turn "Gym at 6am on Monday" into scheduled events instantly. LoopTask understands 
            natural language and creates your perfect schedule.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="gradient-primary text-lg px-8" asChild>
              <Link to="/register">
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8" asChild>
              <Link to="/login">Sign In</Link>
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-16">
          <Card className="border-2 hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center mb-4">
                <Sparkles className="h-6 w-6 text-purple-600" />
              </div>
              <CardTitle>Natural Language</CardTitle>
              <CardDescription>
                Just type what you want to do, when you want to do it. No complex forms or date pickers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/50 p-3 rounded-md text-sm font-mono">
                "Coffee with Sarah tomorrow at 3pm"
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle>Smart Scheduling</CardTitle>
              <CardDescription>
                Automatically detects times, days, and context to create perfectly formatted calendar events.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/50 p-3 rounded-md text-sm font-mono">
                "Team standup every Monday at 9am"
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-indigo-100 flex items-center justify-center mb-4">
                <Repeat className="h-6 w-6 text-indigo-600" />
              </div>
              <CardTitle>Habit Tracking</CardTitle>
              <CardDescription>
                Build lasting habits with recurring tasks and visual progress tracking.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/50 p-3 rounded-md text-sm font-mono">
                "Workout daily at 6am"
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-2 bg-white/80 backdrop-blur-sm">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Why LoopTask?</CardTitle>
            <CardDescription>Built for the way you think, not the way calendars work</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold mb-1">Instant Event Creation</h4>
                  <p className="text-sm text-muted-foreground">
                    No more clicking through date pickers. Just type and go.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold mb-1">Habit Formation</h4>
                  <p className="text-sm text-muted-foreground">
                    Track recurring tasks and build consistent routines.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold mb-1">Calendar Integration</h4>
                  <p className="text-sm text-muted-foreground">
                    Sync with Google Calendar, Outlook, and more (coming soon).
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold mb-1">Smart Parsing</h4>
                  <p className="text-sm text-muted-foreground">
                    Understands context, time zones, and natural date references.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="text-center mt-16">
          <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-muted-foreground mb-8">
            Join thousands of users already scheduling smarter with LoopTask
          </p>
          <Button size="lg" className="gradient-primary text-lg px-8" asChild>
            <Link to="/register">
              Create Free Account
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </main>

      <footer className="border-t bg-white/80 backdrop-blur-sm mt-16">
        <div className="container mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          <p>&copy; 2024 LoopTask. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
