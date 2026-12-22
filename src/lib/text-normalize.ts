// const MAX_SEARCH_VARIANTS = 4;

// function collapseSpaces(text: string): string {
//   return text.replace(/\s+/g, " ").trim();
// }

// export function stripDiacritics(text: string): string {
//   return text.normalize("NFD").replace(/\p{M}/gu, "");
// }

// export function foldDiacritics(text: string): string {
//   return collapseSpaces(stripDiacritics(text).toLowerCase());
// }

// export function withAccentFoldedCopy(text: string): string {
//   const compact = collapseSpaces(text);

//   if (!compact) {
//     return compact;
//   }

//   // const stripped = collapseSpaces(stripDiacritics(compact));

//   if (stripped === compact) {
//     return compact;
//   }

//   return `${compact.replace(/[.]+$/u, "")}. ${foldDiacritics(compact)}`;
// }

// function expandPortugueseToken(token: string): string[] {
//   if (token.length < 3) {
//     return [];
//   }

//   const expanded: string[] = [];
//   const push = (value: string) => {
//     if (value && value !== token) {
//       expanded.push(value);
//     }
//   };

//   let usedSuffix = false;

//   if (token.endsWith("coes") && token.length > 4) {
//     push(`${token.slice(0, -4)}ções`);
//     usedSuffix = true;
//   } else if (token.endsWith("cao") && token.length > 3) {
//     push(`${token.slice(0, -3)}ção`);
//     usedSuffix = true;
//   } else if (token.endsWith("oes") && token.length > 3) {
//     push(`${token.slice(0, -3)}ões`);
//     usedSuffix = true;
//   } else if (token.endsWith("ao")) {
//     push(`${token.slice(0, -2)}ão`);
//     usedSuffix = true;
//   }

//   if (usedSuffix || token.length < 4) {
//     return expanded;
//   }

//   if (token.endsWith("a")) {
//     push(`${token.slice(0, -1)}á`);
//     push(`${token.slice(0, -1)}ã`);
//   } else if (token.endsWith("e")) {
//     push(`${token.slice(0, -1)}ê`);
//     push(`${token.slice(0, -1)}é`);
//   } else if (token.endsWith("o")) {
//     push(`${token.slice(0, -1)}ó`);
//     push(`${token.slice(0, -1)}ô`);
//   } else if (token.endsWith("i")) {
//     push(`${token.slice(0, -1)}í`);
//   } else if (token.endsWith("u")) {
//     push(`${token.slice(0, -1)}ú`);
//   }

//   return expanded;
// }

// export function searchQueryVariants(query: string): string[] {
//   const trimmed = collapseSpaces(query);

//   if (!trimmed) {
//     return [];
//   }

//   const folded = foldDiacritics(trimmed);
//   const variants = new Set<string>([trimmed, folded]);
//   const tokens = folded.split(" ");

//   tokens.forEach((token, index) => {
//     for (const expanded of expandPortugueseToken(token)) {
//       const next = [...tokens];
//       next[index] = expanded;
//       variants.add(next.join(" "));
//     }
//   });

//   return [...variants].slice(0, MAX_SEARCH_VARIANTS);
// }
