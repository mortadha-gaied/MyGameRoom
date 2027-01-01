import type { Score } from '../game/numbers'
import type { Round } from '../types/game'
import type { Attempt } from '../game/ai'

export function Feedback({ value }: { value: Score }) {
  const { exact, misplaced } = value
  const description =
    exact + ' exact, ' + misplaced + ' misplaced, ' + (4 - exact - misplaced) + ' absent'
  return (
    <span className="dots" role="img" title={description} aria-label={description}>
      {[0, 1, 2, 3].map((i) => (
        <i key={i} className={i < exact ? 'exact' : i < exact + misplaced ? 'misplaced' : 'absent'} />
      ))}
    </span>
  )
}
export function Legend() {
  return (
    <div className="legend flex justify-center flex-wrap gap-x-4 gap-y-1">
      <span>
        <i className="exact" />
        Exact
      </span>
      <span>
        <i className="misplaced" />
        Misplaced
      </span>
      <span>
        <i className="absent" />
        Absent
      </span>
    </div>
  )
}

function Entry({ attempt }: { attempt: Attempt }) {
  return (
    <div className="attempt">
      <b>{attempt.digits}</b>
      <Feedback value={attempt.feedback} />
    </div>
  )
}

export function History({
  rounds,
  seat,
  solo,
  rival,
}: {
  rounds: Round[]
  seat: number
  solo: boolean
  rival: string
}) {
  return (
    <section className="history" aria-label="Guess history">
      <div className="row headrow">
        <span>#</span>
        <span>Your guess</span>
        {!solo && <span className="truncate">{rival}</span>}
      </div>
      <div className="scroll" tabIndex={rounds.length > 2 ? 0 : undefined}>
        {!rounds.length && <p className="p-3 text-sm text-center">Your guesses will appear here</p>}
        {[...rounds].reverse().map((r, i) => (
          <div key={rounds.length - i} className="row">
            <span>{rounds.length - i}</span>
            <Entry attempt={seat ? r.theirs! : r.mine} />
            {!solo && <Entry attempt={seat ? r.mine : r.theirs!} />}
          </div>
        ))}
      </div>
      <Legend />
    </section>
  )
}
