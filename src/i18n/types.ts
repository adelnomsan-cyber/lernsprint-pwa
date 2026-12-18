import type { de } from './de';

/** Every section and key of the German dictionary, so translations cannot drift. */
export type Messages = {
  [Section in keyof typeof de]: { [Key in keyof (typeof de)[Section]]: string };
};

type Leaves<T, Prefix extends string = ''> = {
  [Key in keyof T & string]: T[Key] extends string
    ? `${Prefix}${Key}`
    : Leaves<T[Key], `${Prefix}${Key}.`>;
}[keyof T & string];

export type MessageKey = Leaves<Messages>;
