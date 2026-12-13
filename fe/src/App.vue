<script setup lang="ts">
import {ref} from "vue";

const showSpinner = ref<boolean>(false)
const handleTestApiConnectionClick = async () => {
  showSpinner.value = true
  const response = await fetch("http://localhost:3000/")
  const text = await response.text()
  showSpinner.value = false
  window.alert(text)
}
</script>

<template>
  <h1>Testowa strona projektu</h1>
  <p>Jeśli widzisz tę stronę, wszystkie trzy usługi zostały poprawnie zbudowane i uruchomione</p>
  <p>
    <span>Naciśnij przycisk, by sprawdzić połączenie aplikacji z API:</span>&nbsp;
    <button @click="handleTestApiConnectionClick()">TEST</button>
  </p>
  <div v-show="showSpinner" class="space-y-10">
    <div class="size-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
</template>

<style scoped></style>
