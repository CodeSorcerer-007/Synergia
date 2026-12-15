import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api/client';
import { organizationSchema } from '@/lib/validation/schemas';
import { Button } from '@/components/ui/button';
import { FormField, Input, SelectNative, Textarea } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/primitives';
import { useToast } from '@/components/feedback/Feedback';

function toSlug(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function NewOrganizationPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [slugTouched, setSlugTouched] = useState(false);

  const form = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      orgType: 'CIVIC',
      website: '',
      visibility: 'PUBLIC',
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/organizations', payload),
    onSuccess: (org) => {
      notify({
        title: 'Organization console created',
        description: `${org.name} is ready for challenges and member roles.`,
        tone: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['organizations', 'mine'] });
      navigate(`/org/${org.slug}`);
    },
    onError: (err) => {
      notify({ title: 'Creation failed', description: err.message, tone: 'danger' });
    },
  });

  const nameReg = form.register('name');

  return (
    <div className="synergia-container py-10 max-w-2xl space-y-6">
      <header className="space-y-1.5 border-b border-[var(--border-hairline)] pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Organization Onboarding
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Create Organization Console
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Publish structured engineering challenges, invite challenge managers, and oversee team
          workspaces.
        </p>
      </header>

      <Card>
        <CardContent className="pt-6">
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((vals) =>
              createMutation.mutate({
                ...vals,
                website: vals.website || null,
              })
            )}
          >
            <FormField
              label="Organization Name"
              htmlFor="org-name"
              required
              error={form.formState.errors.name?.message}
            >
              <Input
                id="org-name"
                placeholder="CivicGrid Digital Lab"
                error={form.formState.errors.name?.message}
                {...nameReg}
                onChange={(e) => {
                  nameReg.onChange(e);
                  if (!slugTouched) {
                    form.setValue('slug', toSlug(e.target.value), { shouldValidate: false });
                  }
                }}
              />
            </FormField>

            <FormField
              label="URL Slug"
              htmlFor="org-slug"
              required
              error={form.formState.errors.slug?.message}
              hint="Lowercase letters, numbers, and hyphens only."
            >
              <Input
                id="org-slug"
                className="font-mono"
                placeholder="civicgrid-digital-lab"
                error={form.formState.errors.slug?.message}
                {...form.register('slug', {
                  onChange: () => setSlugTouched(true),
                })}
              />
            </FormField>

            <FormField
              label="Description"
              htmlFor="org-desc"
              error={form.formState.errors.description?.message}
            >
              <Textarea
                id="org-desc"
                placeholder="Describe your organization's mission, focus domains, and verification standards..."
                error={form.formState.errors.description?.message}
                {...form.register('description')}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Organization Type" htmlFor="org-type">
                <SelectNative id="org-type" {...form.register('orgType')}>
                  <option value="CIVIC">Civic</option>
                  <option value="NONPROFIT">Nonprofit</option>
                  <option value="UNIVERSITY">University</option>
                  <option value="COMMUNITY">Community</option>
                  <option value="STARTUP">Startup</option>
                  <option value="ENTERPRISE">Enterprise</option>
                </SelectNative>
              </FormField>

              <FormField label="Visibility" htmlFor="org-vis">
                <SelectNative id="org-vis" {...form.register('visibility')}>
                  <option value="PUBLIC">Public</option>
                  <option value="MEMBERS_ONLY">Members Only</option>
                  <option value="PRIVATE">Private</option>
                </SelectNative>
              </FormField>

              <FormField
                label="Website (optional)"
                htmlFor="org-site"
                error={form.formState.errors.website?.message}
              >
                <Input
                  id="org-site"
                  type="url"
                  placeholder="https://org.example.org"
                  {...form.register('website')}
                />
              </FormField>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="submit" size="lg" loading={createMutation.isPending}>
                Create Organization Console
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
