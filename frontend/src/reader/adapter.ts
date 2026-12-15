export interface ReaderAdapter {
  open(source: { bookId: string }): Promise<void>;
  goTo(cfi: string): Promise<void>;
  close(): Promise<void>;
}
