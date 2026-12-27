import { Component, type ComponentChildren } from "preact";

/** What memo of preact/compat does, without the rest of compat, which would only make the bundle bigger. */
export const memo = <P extends object>(draw: (props: P) => ComponentChildren) =>
  class extends Component<P> {
    override shouldComponentUpdate(next: Readonly<P>) {
      const was = this.props as P;
      for (const k in next) if (next[k as keyof P] !== was[k as keyof P]) return true;
      return false;
    }
    render() {
      return draw(this.props as P);
    }
  };
