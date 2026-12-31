export const oauthEmail = {
  normalize(value: string): string {
    return value.trim().toLowerCase();
  },

  matches(expected: string, actual: string): boolean {
    return this.normalize(expected) === this.normalize(actual);
  },
};
