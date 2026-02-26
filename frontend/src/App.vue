<template>
    <router-view />
</template>

<script>
export default {
    name: 'App'
}
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');

:root {
    /* Spacing */
    --spacing-xs: 4px;
    --spacing-sm: 8px;
    --spacing-md: 16px;
    --spacing-lg: 24px;
    --spacing-xl: 32px;

    /* Border radius */
    --radius-sm: 4px;
    --radius-md: 8px;
    --radius-lg: 12px;

    /* Backgrounds */
    --color-background: #ffffff;
    --color-background-secondary: #f5f5f5;

    /* Text */
    --color-foreground: #1a1a1a;
    --color-foreground-secondary: #666666;

    /* Border */
    --color-border: #e0e0e0;

    /* Primary (blue) */
    --color-primary: #0066cc;
    --color-primary-light: #e8f0fe;

    /* Success (green) */
    --color-success: #16a34a;
    --color-success-light: #e6f4ea;

    /* Warning (yellow) */
    --color-warning: #eab308;
    --color-warning-light: #fff7e6;

    /* Error (red) */
    --color-error: #dc2626;
    --color-error-light: #fff1f0;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: 'Inter', sans-serif;
}

.flex-column {
    display: flex;
    flex-direction: column;
}

.align-center {
    align-items: center;
}
</style>
