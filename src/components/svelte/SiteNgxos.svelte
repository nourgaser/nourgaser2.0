<script lang="ts">
  // The site's mount of the ngxos engine: registers the site's themes and the
  // season setting, then hands over to the engine.
  import NgxosRoot from './ngxos/NgxosRoot.svelte';
  import { registerSiteThemes } from '../../site/themes';

  let { projectSlugs = [] }: { projectSlugs?: string[] } = $props();
  registerSiteThemes();
</script>

<NgxosRoot {projectSlugs} />
