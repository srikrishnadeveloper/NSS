import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Upload, X, Calendar, Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getSharedActivities, shareActivity, localDateStamp } from '@/lib/demo-store';

interface Activity {
  id: string;
  title: string;
  description: string;
  batch: string;
  date: string;
  photos: string[];
  status: 'shared';
}

interface SelectedPhoto {
  file: File;
  previewUrl: string;
}

const daysAgo = (days: number) => localDateStamp(new Date(Date.now() - days * 24 * 60 * 60 * 1000));

const ActivityUpdateCard = () => {
  const [selectedBatch, setSelectedBatch] = useState<string>('');
  const [activityTitle, setActivityTitle] = useState<string>('');
  const [activityDescription, setActivityDescription] = useState<string>('');
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState('');
  const { toast } = useToast();

  const [recentActivities, setRecentActivities] = useState<Activity[]>(() => [
    ...getSharedActivities(),
    {
      id: 'sample-football-session',
      title: 'Football Training Session',
      description: 'Focused on dribbling, close control and quick passing triangles.',
      batch: 'Morning Batch A',
      date: daysAgo(2),
      photos: ['training-photo-1.jpg', 'training-photo-2.jpg'],
      status: 'shared'
    }
  ]);

  const batches = ['Morning Batch A', 'Evening Batch B', 'Weekend Batch C'];

  const clearSelectedPhotos = () => {
    selectedPhotos.forEach(photo => URL.revokeObjectURL(photo.previewUrl));
    setSelectedPhotos([]);
  };

  const selectedPhotosRef = useRef(selectedPhotos);

  useEffect(() => {
    selectedPhotosRef.current = selectedPhotos;
  }, [selectedPhotos]);

  useEffect(() => {
    return () => {
      selectedPhotosRef.current.forEach(photo => URL.revokeObjectURL(photo.previewUrl));
    };
  }, []);

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newPhotos = Array.from(files).map(file => ({
        file,
        previewUrl: URL.createObjectURL(file)
      }));
      setSelectedPhotos(previous => [...previous, ...newPhotos]);
    }
    event.target.value = '';
  };

  const removePhoto = (index: number) => {
    setSelectedPhotos(previous => {
      const removed = previous[index];
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return previous.filter((_, photoIndex) => photoIndex !== index);
    });
  };

  const resetForm = () => {
    setShowForm(false);
    setSelectedBatch('');
    setActivityTitle('');
    setActivityDescription('');
    setFormError('');
    clearSelectedPhotos();
  };

  const handleSubmitActivity = async () => {
    if (!selectedBatch || !activityTitle.trim() || !activityDescription.trim()) {
      setFormError('Choose a batch and enter both a title and description before sharing.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);

    await new Promise(resolve => setTimeout(resolve, 450));
    const shared = shareActivity({
      title: activityTitle.trim(),
      description: activityDescription.trim(),
      batch: selectedBatch,
      photos: selectedPhotos.map(photo => photo.file.name)
    });
    setRecentActivities(previous => [shared, ...previous]);
    toast({
      title: 'Activity shared',
      description: 'The update is now visible in the parent dashboard demo.'
    });
    setIsSubmitting(false);
    resetForm();
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-foreground">Activity updates</h2>
            <p className="mt-1 text-sm text-muted-foreground">Share training notes and photo evidence with parents.</p>
          </div>
          <Button onClick={() => setShowForm(show => !show)} size="sm" className="h-10 bg-primary font-medium text-primary-foreground hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
            New
          </Button>
        </div>
      </div>

      <div className="space-y-5 px-5 py-5">
        {showForm && (
          <div className="space-y-4 rounded-lg border border-border bg-secondary p-4 sm:p-5">
            <div>
              <Label htmlFor="activity-batch" className="mb-2 block text-sm font-semibold text-foreground">Batch</Label>
              <Select value={selectedBatch} onValueChange={setSelectedBatch}>
                <SelectTrigger id="activity-batch" className="h-11 rounded-lg border-border bg-card">
                  <SelectValue placeholder="Select batch" />
                </SelectTrigger>
                <SelectContent>
                  {batches.map(batch => (
                    <SelectItem key={batch} value={batch}>
                      {batch}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="title" className="mb-2 block text-sm font-semibold text-foreground">Activity title</Label>
              <Input
                id="title"
                placeholder="e.g., Football passing triangles"
                value={activityTitle}
                onChange={event => setActivityTitle(event.target.value)}
                className="h-11 rounded-lg border-border bg-card"
              />
            </div>

            <div>
              <Label htmlFor="description" className="mb-2 block text-sm font-semibold text-foreground">What should parents know?</Label>
              <Textarea
                id="description"
                placeholder="Share what the group practiced, improved, or should review at home."
                value={activityDescription}
                onChange={event => setActivityDescription(event.target.value)}
                rows={3}
                className="resize-none rounded-lg border-border bg-card"
              />
            </div>

            <div>
              <Label className="mb-2 block text-sm font-semibold text-foreground">Photos <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <div className="rounded-lg border border-dashed border-border bg-card p-5 text-center">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                  id="photo-upload"
                />
                <label htmlFor="photo-upload" className="cursor-pointer focus-within:outline-none">
                  <Upload className="mx-auto mb-2 h-7 w-7 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">Add training photos</p>
                  <p className="mt-1 text-xs text-muted-foreground">Images stay in this browser demo.</p>
                </label>
              </div>
            </div>

            {selectedPhotos.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {selectedPhotos.map((photo, index) => (
                  <div key={photo.previewUrl} className="group relative">
                    <img
                      src={photo.previewUrl}
                      alt={`Selected training upload ${index + 1}`}
                      className="aspect-square w-full rounded-lg border border-border object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => removePhoto(index)}
                      className="absolute -right-2 -top-2 rounded-full bg-destructive p-1.5 text-destructive-foreground opacity-100 shadow-sm transition-opacity focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {formError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {formError}
              </p>
            )}

            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <Button
                onClick={handleSubmitActivity}
                disabled={isSubmitting}
                className="h-11 flex-1 rounded-lg bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {isSubmitting ? 'Sharing…' : 'Share with parents'}
              </Button>
              <Button
                onClick={resetForm}
                variant="outline"
                className="h-11 rounded-lg border-border px-5"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h3 className="font-bold text-foreground">Recent updates</h3>
          {recentActivities.map(activity => (
            <article key={activity.id} className="rounded-lg border border-border bg-secondary p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-foreground">{activity.title}</h4>
                    <Badge variant="default" className="rounded-md px-2 py-0.5 text-xs font-medium">Shared</Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{activity.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />{activity.date}</span>
                    <span>{activity.batch}</span>
                    <span>{activity.photos.length} photo{activity.photos.length === 1 ? '' : 's'}</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ActivityUpdateCard;
