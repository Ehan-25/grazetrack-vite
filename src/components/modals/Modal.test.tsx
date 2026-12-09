import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Modal from './Modal';
import stylesheet from '@/testStyles';

describe('Modal', () => {
  it('associates the dialog with its title and provides a named close control', () => {
    const markup = renderToStaticMarkup(
      <Modal
        title="Edit paddock"
        onClose={() => undefined}
        footer={<button type="button">Save changes</button>}
      >
        <p>Paddock details</p>
      </Modal>,
    );
    const titleId = markup.match(/aria-labelledby="([^"]+)"/)?.[1];

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(titleId).toBeTruthy();
    expect(markup).toContain(`<h2 class="mh-title" id="${titleId}">Edit paddock</h2>`);
    expect(markup).toContain('aria-label="Close dialog"');
  });

  it('uses a visible boundary for the dialog surface', () => {
    const start = stylesheet.lastIndexOf('\n.modal {');
    const openBrace = stylesheet.indexOf('{', start);
    const closeBrace = stylesheet.indexOf('}', openBrace);
    const modalRule = stylesheet.slice(openBrace, closeBrace + 1);

    expect(modalRule).toContain('border: 1px solid var(--border-strong);');
  });
});
