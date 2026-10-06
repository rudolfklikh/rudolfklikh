import type { Config } from "@react-router/dev/config";

export default {
  // Static output only: build/client can be dropped on any static host.
  ssr: false,
  async prerender({ getStaticPaths }) {
    return [...getStaticPaths(), "/404"];
  },
} satisfies Config;
