<template>
  <main class="page page--lobby">
    <header class="page__header">
      <div>
        <div class="roomCode-container">
          <h1 class="page__title">Sala {{ roomCode }}</h1>
          <button class="btn-copy" @click="copyRoomCode">
            <font-awesome-icon :icon="['far', 'clipboard']" />
          </button>
        </div>

        <p class="page__subtitle">Comparte el código con tus amigos para que se unan.</p>
        <p class="page__subtitle">{{ $t('game.themeLabel') }}: <strong>{{ categoryLabel }}</strong></p>
      </div>
    </header>

    <section class="page__content">
      <section class="card">
        <h2 class="title">Jugadores <span class="player-count">{{ players.length }}/3</span></h2>
        <p class="start-status" role="status">
          {{ canStart ? 'Ya podéis empezar' : `Necesitáis ${3 - players.length} jugador${3 - players.length === 1 ? '' : 'es'} más para empezar` }}
        </p>

        <ul class="list">
          <li v-for="p in players" :key="p.id" class="list__item">
            <span class="player">
              <span
                class="dot"
                :class="{ 'dot--on': p.connected, 'dot--off': !p.connected }"
              ></span>
              <span class="player__name">{{ p.name }}</span>
              <span v-if="!p.connected" class="player__status">(reconectando…)</span>
            </span>

            <span v-if="p.isHost" class="badge">Anfitrión</span>
          </li>
        </ul>
      </section>
    </section>

    <footer class="page__footer">
      <button v-if="isHost" class="btn btn--secondary" :disabled="!canStart" @click="startGame">{{ startLabel }}</button>
      <button v-if="isHost" class="btn" @click="copyInviteLink">Copiar enlace</button>
      <button v-if="isHost" class="btn" @click="shareByWhatsApp">Compartir por WhatsApp</button>
      <button class="btn btn--secondary btn--leave" @click="exitToHome">Salir de la sala</button>
    </footer>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useGameSocket } from '@/composables/useGameSocket'
import { useUiStore } from '@/stores/uiStore'
import { useHead } from '@unhead/vue'
import { i18n } from '@/i18n'
import { fetchCategoryOptions, getCategoryLabel, type CategoryOption } from '@/services/categories'

useHead({
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

const route = useRoute()
const { socket, gameStore, exitToHome } = useGameSocket()
const uiStore = useUiStore()
const categoryOptions = ref<CategoryOption[]>([])

const roomCode = computed(() => route.params.code as string)
const categoryLabel = computed(() => getCategoryLabel(categoryOptions.value, gameStore.categoryId, i18n.global.locale.value))

const players = computed(() => gameStore.players)
const canStart = computed(() => players.value.length >= 3)
const isHost = computed(() => gameStore.isHost)
const mode = computed(() => gameStore.mode)
const startLabel = computed(() => (mode.value === 'manual' ? 'Repartir roles' : 'Empezar partida'))

onMounted(() => {
  void fetchCategoryOptions()
    .then((options) => { categoryOptions.value = options })
    .catch(() => {})
})

function startGame() {
  if (!roomCode.value || !canStart.value) return
  socket.emit('startGame', { roomCode: roomCode.value })
}

const inviteLink = computed(() => {
  if (!gameStore.roomCode) return ''
  return `${window.location.origin}/join/${encodeURIComponent(gameStore.roomCode)}`
})

const copyInviteLink = async () => {
  if (!inviteLink.value) return
  try {
    await navigator.clipboard.writeText(inviteLink.value)
    uiStore.showInfo('Enlace copiado al portapapeles', 'Invitación')
  } catch (err) {
    console.error(err)
    // Fallback si el navegador no soporta clipboard
    prompt('Copia este enlace:', inviteLink.value)
  }
}

function copyRoomCode() {
  if (navigator.clipboard && gameStore.roomCode) {
    navigator.clipboard.writeText(gameStore.roomCode)
    uiStore.showInfo('Código copiado al portapapeles', 'Código de sala')
  }
}

const shareByWhatsApp = () => {
  if (!inviteLink.value) return

  const message = `Únete a mi partida de Impostor con este enlace: ${inviteLink.value}`
  const encoded = encodeURIComponent(message)

  const url = `https://wa.me/?text=${encoded}`

  window.open(url, '_blank')
}
</script>

<style scoped>
.share-box {
  margin-bottom: 1rem;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  background: #f5f5f5;
  font-size: 0.9rem;

  .share-link {
    margin: 0.5rem 0;
    padding: 0.5rem;
    background: white;
    border-radius: 4px;
    font-family: monospace;
    word-break: break-all;
  }

  .share-actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
}

.roomCode-container {
  display: flex;
  justify-content: center;
}

.btn-copy {
  background: transparent;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  color: white;

  &:hover {
    color: cadetblue;
  }
}

.player {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  display: inline-block;
  background: #d9534f; /* rojo por defecto */
}

.dot--on {
  background: #2ecc71; /* verde */
}

.dot--off {
  background: #d9534f; /* rojo */
}

.player__status {
  opacity: 0.7;
  font-size: 0.9rem;
}

.player__name {
  color: #b4dc51;
}
.title {
  color: #9ca3af;
}
.player-count {
  color: #b4dc51;
}
.start-status {
  margin: 0 0 0.5rem;
  color: #b4dc51;
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Móviles muy pequeños (iPhone SE, 13 mini, etc. - 375px o menos) */
@media (max-width: 375px) {
  .page__title {
    font-size: 1.5rem;
  }

  .page__subtitle {
    font-size: 0.85rem;
  }

  .title {
    font-size: 1rem;
  }

  .player-count {
    font-size: 0.9rem;
  }

  .start-status {
    font-size: 0.9rem;
  }

  .list__item {
    padding: 8px 10px;
  }

  .player__name {
    font-size: 0.9rem;
  }

  .player__status {
    font-size: 0.8rem;
  }

  .badge {
    padding: 3px 6px;
    font-size: 0.7rem;
  }

  .btn {
    min-height: 40px;
    padding: 0.7rem 0.875rem;
    font-size: 0.9rem;
  }

  .btn-copy {
    font-size: 1rem;
  }

  .page__footer {
    gap: 8px;
  }
}
</style>
