import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, UserCheck, ArrowRight, Loader2, AlertCircle, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';

export default function AcceptInvitationPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleAccept = async () => {
    if (!token) return;
    setLoading(true);
    setError('');

    try {
      const res = await api.post(`/invitations/${token}/accept`);
      setSuccess(true);
      const businessId = res.data?.businessId;
      setTimeout(() => {
        if (businessId) {
          navigate(`/biz/${businessId}`);
        } else {
          navigate('/biz');
        }
      }, 1200);
    } catch (err) {
      setError(err.message || 'Failed to accept invitation. The invitation link may have expired or is invalid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-[hsl(var(--primary))] flex items-center justify-center font-bold text-white shadow-sm">
              Q
            </div>
            <span className="font-extrabold text-xl tracking-tight">Que</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Team Invitation</h1>
        </div>

        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-xl">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] mb-2">
              <UserCheck size={28} />
            </div>
            <CardTitle className="text-xl">Join Business Team</CardTitle>
            <CardDescription className="text-xs">
              You have been invited to collaborate on Que Queue Management.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-4">
            {error && (
              <div className="p-3 rounded-xl bg-[hsl(var(--destructive)/0.15)] border border-[hsl(var(--destructive)/0.3)] text-[hsl(var(--destructive))] text-xs font-semibold flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-900 dark:text-emerald-200 text-center space-y-2">
                <ShieldCheck size={28} className="mx-auto text-emerald-500" />
                <p className="font-bold text-sm">Invitation Accepted!</p>
                <p className="text-xs opacity-80">Redirecting to your business console...</p>
              </div>
            ) : !isAuthenticated ? (
              /* User not logged in */
              <div className="space-y-4 text-center">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Please log in or create an account with the invited email to accept this invitation and enter the workspace.
                </p>
                <div className="flex flex-col gap-2.5">
                  <Link to={`/login?redirect=/invite/${token}`}>
                    <Button className="w-full text-xs">
                      Log In to Accept
                    </Button>
                  </Link>
                  <Link to={`/register?redirect=/invite/${token}`}>
                    <Button variant="outline" className="w-full text-xs">
                      Create an Account
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              /* User is logged in */
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.5)] border border-[hsl(var(--border))] text-xs space-y-1">
                  <p className="text-[11px] text-[hsl(var(--muted-foreground))]">Signed in as:</p>
                  <p className="font-semibold text-[hsl(var(--foreground))]">{user?.email}</p>
                </div>

                <Button
                  onClick={handleAccept}
                  disabled={loading}
                  className="w-full gap-2 text-xs"
                >
                  {loading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Accepting Invitation...
                    </>
                  ) : (
                    <>
                      Accept Invitation & Join <ArrowRight size={14} />
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-[hsl(var(--muted-foreground))]">
          Need help? Contact your business administrator or <Link to="/" className="underline">visit Que home</Link>.
        </p>
      </div>
    </div>
  );
}
