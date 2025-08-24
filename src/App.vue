<template>
  <div id="app">
    <TetrisGame />
  </div>
</template>

<script setup lang="ts">
import TetrisGame from './components/TetrisGame.vue'
</script>

<style scoped>
#app {
  width: 100vw;
  height: 100vh;
  position: relative;
}
</style>