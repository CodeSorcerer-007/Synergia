import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { ShowcaseBadge, ShowcaseNotice, VerificationBadge } from '@/components/ui/primitives';
import { FormField, Input } from '@/components/ui/input';
import { ThemeProvider, useTheme } from '@/app/providers/ThemeProvider';
import { TaskKanbanBoard } from '@/components/workspace/plan/TaskViews';
import { ToastProvider } from '@/components/feedback/Feedback';
import { ImpactTab } from '@/components/workspace/ImpactTab';
import { safeExternalHref } from '@/lib/utils';
import { api } from '@/lib/api/client';
import { PresentationPage } from '@/pages/PresentationPage';

function ThemeProbe() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      Current theme: {theme}
    </button>
  );
}

describe('Showcase provenance, security helpers, themes & accessibility', () => {
  it('renders unmistakable showcase labels and prevents showcase solutions from appearing verified', () => {
    render(
      <div>
        <ShowcaseBadge kind="organization" />
        <ShowcaseBadge kind="solution" />
        <ShowcaseNotice kind="solution" />
        <VerificationBadge status="PLATFORM_VERIFIED" showcase />
      </div>
    );

    expect(screen.getByText('Sample Organization')).toBeInTheDocument();
    expect(screen.getAllByText(/Illustrative/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('Platform Verified')).not.toBeInTheDocument();
  });

  it('wires FormField aria-describedby and aria-invalid to child inputs cleanly', () => {
    const { rerender } = render(
      <FormField label="Project URL" htmlFor="proj-url" hint="Must start with https://">
        <Input id="proj-url" />
      </FormField>
    );

    const input = screen.getByLabelText('Project URL');
    expect(input).toHaveAttribute('aria-describedby', 'proj-url-hint');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');

    rerender(
      <FormField label="Project URL" htmlFor="proj-url" error="Enter a valid HTTPS URL">
        <Input id="proj-url" />
      </FormField>
    );
    expect(input).toHaveAttribute('aria-describedby', 'proj-url-error');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid HTTPS URL');
  });

  it('blocks unsafe javascript/data schemes in safeExternalHref while allowing http/https', () => {
    expect(safeExternalHref('https://example.org/demo')).toBe('https://example.org/demo');
    expect(safeExternalHref('http://localhost:5173/docs')).toBe('http://localhost:5173/docs');
    expect(safeExternalHref('javascript:alert(1)')).toBeNull();
    expect(safeExternalHref('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(safeExternalHref('vbscript:msgbox(1)')).toBeNull();
    expect(safeExternalHref('')).toBeNull();
  });

  it('toggles ThemeProvider light/dark class safely even when localStorage throws', async () => {
    const user = userEvent.setup();
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'SecurityError');
    });

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    const btn = screen.getByRole('button', { name: /Current theme:/i });
    const initialDark = document.documentElement.classList.contains('dark');
    await user.click(btn);
    expect(document.documentElement.classList.contains('dark')).toBe(!initialDark);

    setItemSpy.mockRestore();
  });

  it('provides keyboard/touch accessible status mover inside TaskKanbanBoard', async () => {
    const user = userEvent.setup();
    const onDropOnCol = vi.fn();
    const sampleTask = {
      id: 't-1',
      title: 'Validate offline queue replay',
      status: 'TODO',
      priority: 'HIGH',
      version: 1,
    };

    render(
      <TaskKanbanBoard
        tasks={[sampleTask]}
        allTasks={[sampleTask]}
        canWrite
        draggedTaskId={null}
        dropTargetCol={null}
        onDragStart={vi.fn()}
        onDragOverCol={vi.fn()}
        onDragLeaveCol={vi.fn()}
        onDropOnCol={onDropOnCol}
        onSelectTask={vi.fn()}
      />
    );

    const statusSelect = screen.getByLabelText(/Move "Validate offline queue replay" to column/i);
    await user.selectOptions(statusSelect, 'IN_PROGRESS');
    expect(onDropOnCol).toHaveBeenCalledWith(sampleTask, 'IN_PROGRESS');
  });

  it('gates ImpactTab graduation form to team leads/org managers and surfaces query errors with retry', async () => {
    const getSpy = vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('Network offline'));
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { rerender } = render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <ToastProvider>
            <ImpactTab
              workspace={{
                id: 'ws-1',
                challengeId: 'ch-1',
                workspaceRole: 'CONTRIBUTOR',
                isOrgManager: false,
                canSubmitDeliverables: false,
                showcase: false,
              }}
            />
          </ToastProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/Could not load solution record/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();

    getSpy.mockRejectedValueOnce(Object.assign(new Error('Not found'), { status: 404 }));
    qc.clear();
    rerender(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <ToastProvider>
            <ImpactTab
              workspace={{
                id: 'ws-2',
                challengeId: 'ch-2',
                workspaceRole: 'CONTRIBUTOR',
                isOrgManager: false,
                canSubmitDeliverables: false,
                showcase: false,
              }}
            />
          </ToastProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/No published solution yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Publish Solution/i })).not.toBeInTheDocument();
    getSpy.mockRestore();
  });

  it('renders PresentationPage Slide 1 with exact team members and valid .pptx download link', () => {
    render(
      <MemoryRouter>
        <PresentationPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Viswanathan Ashok')).toBeInTheDocument();
    expect(screen.getByText('Jason Samuel')).toBeInTheDocument();
    expect(screen.queryByText(/Roll\s*No|Project Role/i)).not.toBeInTheDocument();

    const downloadLink = screen.getByRole('link', { name: /Download \.pptx/i });
    expect(downloadLink).toHaveAttribute('href', '/SYNERGIA_Project_Presentation.pptx');
    expect(downloadLink).toHaveAttribute('download', 'SYNERGIA_Project_Presentation.pptx');
  });

  it('navigates cleanly across all 7 slides in PresentationPage via clicks and keyboard arrows', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PresentationPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /2\. Abstract/i }));
    expect(screen.getByRole('heading', { name: 'Abstract' })).toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('heading', { name: 'Existing System' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /4\. Proposed System/i }));
    expect(screen.getByRole('heading', { name: 'Proposed System' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /5\. Screenshots/i }));
    expect(screen.getByRole('heading', { name: 'Screenshot of the Project' })).toBeInTheDocument();
    expect(screen.getByAltText(/SYNERGIA Challenge Directory screenshot/i)).toHaveAttribute(
      'src',
      '/slides/03-challenges-directory.png'
    );

    await user.click(screen.getByRole('button', { name: /6\. Sample Coding/i }));
    expect(screen.getByRole('heading', { name: 'Sample Coding' })).toBeInTheDocument();
    expect(screen.getByText(/WorkspaceAccessGuard\.java/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: /Conclusion & Future Scope/i })).toBeInTheDocument();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('heading', { name: 'Sample Coding' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Overview/i }));
    expect(screen.getByText(/Slide Overview — Click any slide to jump/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Close/i }));

    await user.click(screen.getByRole('button', { name: /Speaker Notes/i }));
    expect(screen.getByLabelText('Speaker notes')).toHaveTextContent(/WorkspaceAccessGuard\.java/i);
  });

  it('supports Fullscreen Theater presentation mode with slide HUD, speaker notes, and Escape exit', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PresentationPage />
      </MemoryRouter>
    );

    const enterBtn = screen.getByRole('button', { name: /Present in fullscreen mode/i });
    await user.click(enterBtn);

    const hud = screen.getByTestId('fullscreen-presenter-hud');
    expect(hud).toBeInTheDocument();
    expect(hud).toHaveTextContent('01 / 07');

    await user.click(screen.getByRole('button', { name: 'Next slide in fullscreen' }));
    expect(hud).toHaveTextContent('02 / 07');
    expect(screen.getByRole('heading', { name: 'Abstract' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('fullscreen-presenter-hud')).not.toBeInTheDocument();
  });
});
