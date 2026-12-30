// The boundary around NovaHome's home (guard.ts says what an error does). No DOM of its own while all is well (the
// navigation tree of the home is unchanged); after an error it draws nothing for the instant Decky takes to give the route
// back to Steam, whose own home then shows.
import { Component, type ReactNode } from 'react';
import type { Guard } from './guard';

export class HomeGuard extends Component<{ guard: Guard; children?: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { this.props.guard.failed(error); }
  render() { return this.state.failed ? null : this.props.children ?? null; }
}
