import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Scissors, Plus, Search, Edit2, Trash2, Clock,
  DollarSign, CheckCircle2, XCircle, ArrowLeft, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import { Switch } from '@/components/ui/Switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/Dialog';
import api from '@/lib/api';


export default function BusinessServicesPage() {
  const { businessId } = useParams();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Modal State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form Fields
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'General',
    durationMinutes: 15,
    bufferMinutes: 5,
    price: 0,
    isQueueEnabled: true,
    isBookable: true,
  });

  const fetchServices = async () => {
    if (!businessId) return;
    try {
      const res = await api.get(`/businesses/${businessId}/services`);
      setServices(res.data || []);
    } catch (err) {
      console.error('Failed to load services', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [businessId]);

  const handleOpenAdd = () => {
    setEditingService(null);
    setFormData({
      name: '',
      description: '',
      category: 'General',
      durationMinutes: 15,
      bufferMinutes: 5,
      price: 0,
      isQueueEnabled: true,
      isBookable: true,
    });
    setFormError('');
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      description: service.description || '',
      category: service.category || 'General',
      durationMinutes: service.durationMinutes,
      bufferMinutes: service.bufferMinutes || 0,
      price: service.price || 0,
      isQueueEnabled: service.isQueueEnabled ?? true,
      isBookable: service.isBookable ?? true,
    });
    setFormError('');
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('Service name is required');
      return;
    }
    if (formData.durationMinutes < 1) {
      setFormError('Duration must be at least 1 minute');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingService) {
        await api.patch(
          `/businesses/${businessId}/services/${editingService.id || editingService._id}`,
          formData
        );
      } else {
        await api.post(`/businesses/${businessId}/services`, formData);
      }
      setIsDialogOpen(false);
      await fetchServices();
    } catch (err) {
      setFormError(err.message || 'Failed to save service');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (!confirm('Are you sure you want to deactivate this service? Past queue records will be preserved.')) return;
    try {
      await api.delete(`/businesses/${businessId}/services/${serviceId}`);
      await fetchServices();
    } catch (err) {
      alert(err.message || 'Failed to deactivate service');
    }
  };

  const filteredServices = services.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.description && s.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'All' || s.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['All', ...new Set(services.map((s) => s.category).filter(Boolean))];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* ── Top Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[hsl(var(--border))]">
        <div>
          <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
            <Link to={`/biz/${businessId}`} className="hover:text-[hsl(var(--foreground))] flex items-center gap-1">
              <ArrowLeft size={12} /> Business Dashboard
            </Link>
            <span>/</span>
            <span>Services</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Services & Offerings</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            Configure service catalog, appointment slots, durations, buffers, and queue availability.
          </p>
        </div>

        <Button onClick={handleOpenAdd} className="gap-2 shrink-0">
          <Plus size={16} /> Add New Service
        </Button>
      </div>

      {/* ── Filter & Search Bar ── */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
          <Input
            placeholder="Search services..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className="text-xs h-8 px-3 rounded-full shrink-0"
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* ── Services Grid ── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
          <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
          <p className="text-sm">Loading services catalog...</p>
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="rounded-[var(--radius-3xl)] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card)/0.5)] p-12 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))]">
            <Scissors size={28} />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-bold">
              {searchQuery ? 'No services match your search' : 'No services configured'}
            </h3>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              {searchQuery
                ? 'Try adjusting your search query or category filter.'
                : 'Add offerings so customers can select services when joining virtual queues or booking visits.'}
            </p>
          </div>
          {!searchQuery && (
            <Button onClick={handleOpenAdd} size="sm" className="gap-1.5 text-xs">
              <Plus size={14} /> Create First Service
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((service) => (
            <Card
              key={service.id || service._id}
              className={`border-[hsl(var(--border))] bg-[hsl(var(--card))] flex flex-col justify-between transition-all hover:shadow-md ${
                !service.isActive ? 'opacity-60 bg-[hsl(var(--muted)/0.3)]' : ''
              }`}
            >
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base leading-snug">{service.name}</h3>
                    <span className="text-[11px] font-medium text-[hsl(var(--primary))] uppercase tracking-wider">
                      {service.category || 'General'}
                    </span>
                  </div>
                  <Badge variant={service.isActive ? 'outline' : 'secondary'} className="text-[10px]">
                    {service.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                {service.description && (
                  <p className="text-xs text-[hsl(var(--muted-foreground))] line-clamp-2">
                    {service.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[hsl(var(--border))] text-xs">
                  <div className="flex items-center gap-1.5 text-[hsl(var(--muted-foreground))]">
                    <Clock size={14} className="text-[hsl(var(--primary))]" />
                    <span>
                      <strong className="text-[hsl(var(--foreground))]">{service.durationMinutes}</strong> mins
                      {service.bufferMinutes > 0 && ` (+${service.bufferMinutes}m)`}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[hsl(var(--muted-foreground))] justify-end">
                    <DollarSign size={14} className="text-emerald-500" />
                    <span className="font-bold text-[hsl(var(--foreground))]">
                      {service.price ? `$${service.price.toFixed(2)}` : 'Free'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${
                      service.isQueueEnabled
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-zinc-500/10 text-zinc-500'
                    }`}
                  >
                    {service.isQueueEnabled ? <CheckCircle2 size={10} /> : <XCircle size={10} />} Queue
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${
                      service.isBookable
                        ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                        : 'bg-zinc-500/10 text-zinc-500'
                    }`}
                  >
                    {service.isBookable ? <CheckCircle2 size={10} /> : <XCircle size={10} />} Appointments
                  </span>
                </div>
              </CardContent>

              <div className="px-5 py-3 border-t border-[hsl(var(--border))] bg-[hsl(var(--muted)/0.2)] flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenEdit(service)}
                  className="h-8 text-xs gap-1.5"
                >
                  <Edit2 size={13} /> Edit
                </Button>

                {service.isActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteService(service.id || service._id)}
                    className="h-8 text-xs gap-1.5 text-[hsl(var(--destructive))] hover:text-[hsl(var(--destructive))]"
                  >
                    <Trash2 size={13} /> Deactivate
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── Add / Edit Service Dialog ── */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <form onSubmit={handleSubmit} className="space-y-5">
            <DialogHeader>
              <DialogTitle>
                {editingService ? 'Edit Service' : 'Add New Service'}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Set duration, scheduling buffer time, and availability policies for this offering.
              </DialogDescription>
            </DialogHeader>

            {formError && (
              <div className="p-3 rounded-lg bg-[hsl(var(--destructive)/0.15)] text-[hsl(var(--destructive))] text-xs font-semibold">
                {formError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <Label htmlFor="service-name" className="text-xs font-bold">
                  Service Name *
                </Label>
                <Input
                  id="service-name"
                  placeholder="e.g. Standard Consultation or Haircut"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="mt-1 text-xs"
                  required
                />
              </div>

              <div>
                <Label htmlFor="service-desc" className="text-xs font-bold">
                  Description
                </Label>
                <Textarea
                  id="service-desc"
                  placeholder="Brief summary shown to customers..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="mt-1 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="service-category" className="text-xs font-bold">
                    Category
                  </Label>
                  <Input
                    id="service-category"
                    placeholder="e.g. General"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <Label htmlFor="service-price" className="text-xs font-bold">
                    Price ($ USD)
                  </Label>
                  <Input
                    id="service-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="mt-1 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="service-duration" className="text-xs font-bold">
                    Duration (Minutes) *
                  </Label>
                  <Input
                    id="service-duration"
                    type="number"
                    min="1"
                    max="480"
                    value={formData.durationMinutes}
                    onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value, 10) || 15 })}
                    className="mt-1 text-xs"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="service-buffer" className="text-xs font-bold">
                    Buffer Time (Minutes)
                  </Label>
                  <Input
                    id="service-buffer"
                    type="number"
                    min="0"
                    max="120"
                    value={formData.bufferMinutes}
                    onChange={(e) => setFormData({ ...formData, bufferMinutes: parseInt(e.target.value, 10) || 0 })}
                    className="mt-1 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[hsl(var(--border))] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold">Enable in Virtual Queue</p>
                    <p className="text-[11px] text-[hsl(var(--muted-foreground))]">
                      Allow customers to take walk-in and remote queue tickets for this service.
                    </p>
                  </div>
                  <Switch
                    checked={formData.isQueueEnabled}
                    onCheckedChange={(checked) => setFormData({ ...formData, isQueueEnabled: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold">Enable for Appointments</p>
                    <p className="text-[11px] text-[hsl(var(--muted-foreground))]">
                      Allow scheduling appointments ahead of time.
                    </p>
                  </div>
                  <Switch
                    checked={formData.isBookable}
                    onCheckedChange={(checked) => setFormData({ ...formData, isBookable: checked })}
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsDialogOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
                {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                {editingService ? 'Save Changes' : 'Create Service'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
