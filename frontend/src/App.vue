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
    --spacing-sm: 8px;
    --spacing-md: 16px;
    --spacing-lg: 24px;
    --spacing-xl: 32px;
    --radius-md: 8px;
    --radius-lg: 12px;
    --color-background: #ffffff;
    --color-background-secondary: #f5f5f5;
    --color-foreground: #1a1a1a;
    --color-foreground-secondary: #666666;
    --color-border: #e0e0e0;
    --color-primary: #007bff;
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
