export function getLocalSaveMessage(recordType: string, context?: string): string {
  return `${recordType} saved on this device${context ? ` for ${context}` : ''}.`;
}
