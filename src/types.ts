// Docs/05 veri modelinin ilk dilimi: Page > Group > Link.
export interface Link { id: string; title: string; url: string }
export interface Group { id: string; title: string; links: Link[] }
export interface Page { id: string; name: string; groups: Group[] }
