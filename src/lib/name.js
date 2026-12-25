// Letters in any language, spaces, and ' - . ( ). Names go into emails, so they cannot hold
// a web link. The same rule as real_name in the database. Change both together.
export const nameOk = (name) => !/[\u0000-\u001F\u007F-\u009F0-9!-&*+,/:-@[-`{-~\u2028-\u202E\u2066-\u2069\u3002\uFF00-\uFF65]|\.[^ ]/.test(name);
