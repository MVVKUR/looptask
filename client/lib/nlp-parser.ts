import { ParsedEvent } from '@shared/types';

export interface ParsingResult {
  parsed: ParsedEvent;
  needsClarification: boolean;
  missingFields: ('date' | 'time')[];
}

export function parseNaturalLanguage(input: string): ParsingResult {
  const lowerInput = input.toLowerCase().trim();
  
  let title = input;
  let date: string | null = null;
  let time: string | null = null;
  let isHabit = false;
  const missingFields: ('date' | 'time')[] = [];

  const habitKeywords = ['every', 'daily', 'weekly', 'each', 'routine'];
  isHabit = habitKeywords.some(keyword => lowerInput.includes(keyword));

  const timePatterns = [
    { regex: /(\d{1,2}):(\d{2})\s*(am|pm)/i, format: 'HH:MM AM/PM' },
    { regex: /(\d{1,2})\s*(am|pm)/i, format: 'H AM/PM' },
    { regex: /at\s+(\d{1,2}):?(\d{2})?\s*(am|pm)?/i, format: 'at H:MM' },
  ];

  for (const pattern of timePatterns) {
    const match = lowerInput.match(pattern.regex);
    if (match) {
      time = match[0].replace(/^at\s+/, '').trim();
      console.log('Extracted time from input:', time);
      title = input.replace(new RegExp(match[0], 'i'), '').trim();
      break;
    }
  }

  const dayPatterns = [
    { regex: /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i, type: 'weekday' },
    { regex: /\b(tomorrow)\b/i, type: 'relative' },
    { regex: /\b(today)\b/i, type: 'relative' },
    { regex: /\b(next\s+week)\b/i, type: 'relative' },
    { regex: /\b(this\s+week)\b/i, type: 'relative' },
    { regex: /on\s+(\d{1,2})\/(\d{1,2})/i, type: 'date' },
    { regex: /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i, type: 'fulldate' },
  ];

  for (const pattern of dayPatterns) {
    const match = lowerInput.match(pattern.regex);
    if (match) {
      date = match[1] || match[0];
      title = title.replace(new RegExp(`on\\s+${match[0]}|${match[0]}`, 'i'), '').trim();
      break;
    }
  }

  title = title
    .replace(/\bat\b/gi, '')
    .replace(/\bon\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!title) {
    title = 'Untitled Event';
  }

  if (!date && !isHabit) {
    missingFields.push('date');
  }
  if (!time) {
    missingFields.push('time');
  }

  const needsClarification = missingFields.length > 0 && !isHabit;

  const formattedTime = time ? formatTime(time) : null;
  console.log('parseNaturalLanguage final time:', { original: time, formatted: formattedTime });

  return {
    parsed: {
      title: title.charAt(0).toUpperCase() + title.slice(1),
      date: date ? formatDate(date) : null,
      time: formattedTime,
      isHabit,
      confidence: calculateConfidence(title, date, time),
    },
    needsClarification,
    missingFields,
  };
}

function formatDate(dateStr: string): string {
  const lower = dateStr.toLowerCase();
  
  if (lower === 'today') {
    return 'Today';
  }
  if (lower === 'tomorrow') {
    return 'Tomorrow';
  }
  
  const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const weekdayMatch = weekdays.find(day => lower.includes(day));
  if (weekdayMatch) {
    return weekdayMatch.charAt(0).toUpperCase() + weekdayMatch.slice(1);
  }
  
  return dateStr;
}

function formatTime(timeStr: string): string {
  const lower = timeStr.toLowerCase().trim();
  console.log('formatTime input:', timeStr, 'lowercased:', lower);

  const match12h = lower.match(/(\d{1,2}):?(\d{2})?\s*(am|pm)/i);
  if (match12h) {
    let hour = parseInt(match12h[1]);
    const minute = match12h[2] || '00';
    const period = match12h[3].toLowerCase();

    if (period === 'pm' && hour !== 12) {
      hour += 12;
    } else if (period === 'am' && hour === 12) {
      hour = 0;
    }

    const result = `${hour.toString().padStart(2, '0')}:${minute}:00`;
    console.log('formatTime match12h result:', result);
    return result;
  }

  const matchSimple = lower.match(/(\d{1,2})\s*(am|pm)/i);
  if (matchSimple) {
    let hour = parseInt(matchSimple[1]);
    const period = matchSimple[2].toLowerCase();

    if (period === 'pm' && hour !== 12) {
      hour += 12;
    } else if (period === 'am' && hour === 12) {
      hour = 0;
    }

    const result = `${hour.toString().padStart(2, '0')}:00:00`;
    console.log('formatTime matchSimple result:', result);
    return result;
  }

  console.log('formatTime no match, returning original:', timeStr);
  return timeStr;
}

function calculateConfidence(title: string, date: string | null, time: string | null): number {
  let confidence = 0;
  
  if (title && title !== 'Untitled Event') confidence += 40;
  if (date) confidence += 30;
  if (time) confidence += 30;
  
  return confidence;
}

export function generateClarificationPrompt(missingFields: ('date' | 'time')[], title: string): string {
  if (missingFields.length === 0) return '';
  
  if (missingFields.includes('date') && missingFields.includes('time')) {
    return `When would you like to schedule "${title}"?`;
  }
  
  if (missingFields.includes('date')) {
    return `What day would you like to schedule "${title}"?`;
  }
  
  if (missingFields.includes('time')) {
    return `What time would you like to schedule "${title}"?`;
  }
  
  return '';
}
