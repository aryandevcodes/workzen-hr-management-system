import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Building2, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { authApi, ApiError } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import type { LoginRequest } from '@/lib/api';
import { Link } from 'react-router-dom';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login, isAuthenticated, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, authLoading, navigate]);

  const onSubmit = (data: LoginFormValues) => {
    setIsLoading(true);

    authApi.login(data as LoginRequest)
      .then((response) => {
        if (response.refreshToken) {
          localStorage.setItem('refreshToken', response.refreshToken);
        }

        login(response.accessToken, response.user);

        toast({
          title: 'Login successful',
          description: `Welcome back, ${response.user.firstName}!`,
        });

        if (response.isFirstLogin) {
          navigate('/change-password', { replace: true });
        } else {
          navigate('/', { replace: true });
        }
      })
      .catch((error) => {
        if (error instanceof ApiError) {
          toast({
            title: 'Login failed',
            description: error.message,
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Error',
            description: 'An unexpected error occurred. Please try again.',
            variant: 'destructive',
          });
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  return (
    <div className="aurora-bg relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-blue-500/30 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 right-1/4 h-80 w-80 rounded-full bg-cyan-400/25 blur-3xl" />
      <Card className="relative z-10 w-full max-w-md border-white/20 !bg-slate-900/50 text-white shadow-[0_24px_64px_-12px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-cyan-400 text-slate-950 shadow-lg shadow-blue-500/30">
            <Building2 className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-white">WorkZen HRMS</CardTitle>
          <CardDescription className="text-slate-200/85">
            Sign in to access payroll, workforce &amp; AI policy tools
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-100">Work Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="admin@workzen.com"
                        type="email"
                        className="border-white/25 bg-white/15 text-white placeholder:text-slate-300/70 focus-visible:bg-white/20 focus-visible:ring-cyan-400"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-rose-200" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-100">Password</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter your password"
                        type="password"
                        className="border-white/25 bg-white/15 text-white placeholder:text-slate-300/70 focus-visible:bg-white/20 focus-visible:ring-cyan-400"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-rose-200" />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:from-blue-400 hover:to-cyan-400"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-5 text-center text-sm">
            <p className="text-slate-200/80">
              Don't have an account?{' '}
              <Link to="/signup" className="font-semibold text-cyan-300 hover:text-cyan-200 hover:underline">
                Sign Up
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
