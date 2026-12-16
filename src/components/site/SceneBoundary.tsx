"use client";

import { Component, type ReactNode } from "react";
import { markSceneReady } from "@/lib/motion";

/** Sem WebGL (ou com erro na cena 3D), a ilha some e o resto do site segue normal. */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    // Libera a tela de carregamento, que espera pela cena.
    markSceneReady();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
