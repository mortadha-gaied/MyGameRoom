import { choose } from './ai'
import type { Game, Level } from './engine'
self.onmessage = (event: MessageEvent<{ board: Game; level: Level }>) => {
  self.postMessage(choose(event.data.board, event.data.level))
}
