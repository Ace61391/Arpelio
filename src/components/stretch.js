// A link whose ::after covers its nearest positioned ancestor: the whole card is clickable. The card wrapper
// needs `relative` and shows focus with focus-within. The link itself must not be positioned, or the ::after
// would cover only the link. Used by NoteCell, the note page's "other instruments" list and the home cards.
export const STRETCH = "after:absolute after:inset-0 after:z-10 after:content-[''] focus:outline-none";
