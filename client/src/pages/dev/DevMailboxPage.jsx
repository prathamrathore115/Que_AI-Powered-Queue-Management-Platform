import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Trash2, RefreshCw, ExternalLink, ArrowLeft, Clock, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import api from '@/lib/api';

export default function DevMailboxPage() {
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchEmails = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/dev/mailbox');
      setEmails(response.data || []);
      if (response.data?.length > 0 && !selectedEmail) {
        setSelectedEmail(response.data[0]);
      }
    } catch {
      setEmails([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = async () => {
    try {
      await api.delete('/dev/mailbox');
      setEmails([]);
      setSelectedEmail(null);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    fetchEmails();
  }, []);

  // Extract URLs from email html
  const extractUrls = (html) => {
    if (!html) return [];
    const matches = html.match(/href="([^"]*)"/g);
    if (!matches) return [];
    return matches.map((m) => m.replace(/href="|"/g, ''));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/0.8)] backdrop-blur-md px-6 py-3">
        <div className="flex items-center gap-4">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]">
            <ArrowLeft size={14} /> Back to App
          </Link>
          <div className="h-4 w-px bg-[hsl(var(--border))]" />
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))]">
              <Mail size={16} />
            </div>
            <h1 className="font-bold text-base">Que Dev Mailbox</h1>
            <Badge variant="secondary" className="text-xs">Dev Only</Badge>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchEmails}
            disabled={isLoading}
            className="gap-1.5"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} /> Refresh
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            disabled={emails.length === 0}
            className="text-[hsl(var(--destructive))] gap-1.5 hover:bg-[hsl(var(--destructive)/0.1)]"
          >
            <Trash2 size={13} /> Clear
          </Button>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Mailbox View: Split List + Preview */}
      <div className="flex-1 flex overflow-hidden">
        {/* Email List Sidebar */}
        <div className="w-80 sm:w-96 border-r border-[hsl(var(--border))] flex flex-col bg-[hsl(var(--card))] overflow-y-auto">
          <div className="p-3 border-b border-[hsl(var(--border))] text-xs text-[hsl(var(--muted-foreground))] flex justify-between items-center">
            <span>{emails.length} message{emails.length === 1 ? '' : 's'} recorded</span>
            <span className="font-mono text-[10px] text-[hsl(var(--foreground-subtle))]">In-memory buffer</span>
          </div>

          {emails.length === 0 ? (
            <div className="p-8 text-center text-[hsl(var(--muted-foreground))] space-y-2 my-auto">
              <Mail className="mx-auto h-8 w-8 text-[hsl(var(--foreground-subtle))]" />
              <p className="text-sm font-medium">Mailbox is empty</p>
              <p className="text-xs text-[hsl(var(--foreground-subtle))]">
                Trigger a registration or password reset to inspect sent emails here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[hsl(var(--border))]">
              {emails.map((email) => {
                const isSelected = selectedEmail?.id === email.id;
                return (
                  <button
                    key={email.id}
                    onClick={() => setSelectedEmail(email)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected
                        ? 'bg-[hsl(var(--primary)/0.08)] border-l-4 border-l-[hsl(var(--primary))]'
                        : 'hover:bg-[hsl(var(--muted)/0.5)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-xs truncate">{email.to}</span>
                      <span className="text-[10px] text-[hsl(var(--foreground-subtle))] shrink-0 flex items-center gap-1">
                        <Clock size={10} /> {new Date(email.sentAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-sm font-medium truncate mb-1">{email.subject}</div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] py-0 px-1.5 uppercase font-mono">
                        {email.type || 'email'}
                      </Badge>
                      <span className="text-xs text-[hsl(var(--muted-foreground))] truncate">
                        {email.text?.substring(0, 50)}...
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Email Preview Area */}
        <div className="flex-1 flex flex-col bg-[hsl(var(--background))] overflow-y-auto p-6">
          {selectedEmail ? (
            <div className="max-w-2xl w-full mx-auto space-y-6">
              {/* Email Metadata Card */}
              <div className="rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 space-y-4 shadow-sm">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h2 className="text-xl font-bold">{selectedEmail.subject}</h2>
                    <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                      To: <strong className="text-[hsl(var(--foreground))]">{selectedEmail.to}</strong> &bull; From: {selectedEmail.from}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 text-xs">
                    {new Date(selectedEmail.sentAt).toLocaleString()}
                  </Badge>
                </div>

                {/* Extracted Action Links */}
                {extractUrls(selectedEmail.html).length > 0 && (
                  <div className="p-3 rounded-[var(--radius-lg)] bg-[hsl(var(--primary)/0.06)] border border-[hsl(var(--primary)/0.2)] space-y-2">
                    <span className="text-xs font-semibold text-[hsl(var(--primary))] flex items-center gap-1.5">
                      <Check size={14} /> Quick Action Links Detected:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {extractUrls(selectedEmail.html).map((url, i) => (
                        <a
                          key={i}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-md)] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-xs font-medium hover:bg-[hsl(var(--primary-hover))] transition-colors shadow-sm"
                        >
                          Open Link <ExternalLink size={12} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Rendered HTML Preview */}
              <div className="rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-white text-black p-6 shadow-sm overflow-hidden">
                <div
                  dangerouslySetInnerHTML={{ __html: selectedEmail.html }}
                  className="prose max-w-none"
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-[hsl(var(--muted-foreground))] text-sm">
              Select an email from the left to view preview and action links
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
