declare module "*.css" {
  const text: string;
  export default text;
}
// The word lists are large; declaring them avoids type-checking every entry.
declare module '*.json' {
  const value: unknown;
  export default value;
}
