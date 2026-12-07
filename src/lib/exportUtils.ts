import type { GeneratedContent } from '../../shared/schemas';
import { downloadTextFile, sanitizeFilename } from '@/lib/utils';
import type { GenerationConfigInput } from '@/types/studio';

function stripControlChars(value: string): string {
  // Remove non-printable control characters except newline and tab
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

export function formatPackageAsText(
  input: Pick<GenerationConfigInput, 'topic' | 'category' | 'language' | 'tone' | 'format'>,
  result: GeneratedContent,
  preferredTitleIndex: number | null = null,
): string {
  const lines: string[] = [];
  lines.push('TITLEi (तितली) — YouTube Content Package');
  lines.push('=========================================');
  lines.push(`Topic: ${stripControlChars(input.topic)}`);
  lines.push(
    `Config: ${input.category} | ${input.format} | ${input.tone} | ${input.language}`,
  );
  lines.push('');

  if (result.titles.length > 0) {
    lines.push('TITLES');
    lines.push('------');
    result.titles.forEach((t, idx) => {
      const marker = preferredTitleIndex === idx ? ' [PREFERRED]' : '';
      lines.push(
        `${idx + 1}. ${stripControlChars(t.text)}${marker} (${t.style} · ${t.text.length} chars · Heuristic ${t.quality_score}/100)`,
      );
    });
    lines.push('');
  }

  if (result.description) {
    lines.push('DESCRIPTION');
    lines.push('-----------');
    lines.push(stripControlChars(result.description));
    lines.push('');
  }

  if (result.descriptions && result.descriptions.length > 1) {
    result.descriptions.slice(1).forEach((desc, i) => {
      lines.push(`ALTERNATIVE DESCRIPTION ${i + 2}`);
      lines.push('-------------------------');
      lines.push(stripControlChars(desc));
      lines.push('');
    });
  }

  if (result.hashtags.length > 0) {
    lines.push('HASHTAGS');
    lines.push('--------');
    lines.push(result.hashtags.map(stripControlChars).join(' '));
    lines.push('');
  }

  if (result.tags.length > 0) {
    lines.push('YOUTUBE TAGS');
    lines.push('------------');
    lines.push(result.tags.map(stripControlChars).join(', '));
    lines.push('');
  }

  if (result.hooks.length > 0) {
    lines.push('OPENING HOOKS');
    lines.push('-------------');
    result.hooks.forEach((hook, i) => {
      lines.push(`${i + 1}. ${stripControlChars(hook)}`);
    });
    lines.push('');
  }

  if (result.thumbnail_ideas.length > 0) {
    lines.push('THUMBNAIL IDEAS');
    lines.push('---------------');
    result.thumbnail_ideas.forEach((idea, i) => {
      lines.push(`${i + 1}. Concept: ${stripControlChars(idea.concept)}`);
      lines.push(`   Text: ${stripControlChars(idea.text)}`);
      lines.push(`   Composition: ${stripControlChars(idea.composition)}`);
      lines.push(`   Colors: ${stripControlChars(idea.colors)}`);
    });
    lines.push('');
  }

  if (result.pinned_comments.length > 0) {
    lines.push('PINNED COMMENTS');
    lines.push('---------------');
    result.pinned_comments.forEach((comment, i) => {
      lines.push(`${i + 1}. ${stripControlChars(comment)}`);
    });
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

export function exportPackageAsTxt(
  input: Pick<GenerationConfigInput, 'topic' | 'category' | 'language' | 'tone' | 'format'>,
  result: GeneratedContent,
  preferredTitleIndex: number | null = null,
) {
  const filename = `${sanitizeFilename(input.topic)}-titlei.txt`;
  const text = formatPackageAsText(input, result, preferredTitleIndex);
  downloadTextFile(filename, text, 'text/plain;charset=utf-8');
}

export function exportPackageAsJson(
  input: GenerationConfigInput,
  result: GeneratedContent,
  preferredTitleIndex: number | null = null,
) {
  const filename = `${sanitizeFilename(input.topic)}-titlei.json`;
  const payload = {
    exportedBy: 'TITLEi (तितली)',
    exportedAt: new Date().toISOString(),
    configuration: {
      topic: stripControlChars(input.topic),
      context: stripControlChars(input.context),
      category: input.category,
      audience: input.audience,
      language: input.language,
      tone: input.tone,
      format: input.format,
      keywords: input.keywords.map(stripControlChars),
      mode: input.mode,
    },
    preferredTitleIndex,
    content: result,
  };
  downloadTextFile(
    filename,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8',
  );
}
