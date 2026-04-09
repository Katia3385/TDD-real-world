export interface DateService {
    isBlackFriday(): boolean;
}
export class VraiDateService implements DateService {
  isBlackFriday(): boolean {
      return new Date() > new Date('2025-11-28T00:00:00') && new Date() < new Date('2025-11-30T23:59:59');
  }
}