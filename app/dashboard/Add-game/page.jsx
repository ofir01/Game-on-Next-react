'use client';
import EditingGame from '../../Component/game/Card/EditingGame'
import { useGameActions } from '../../hooks/games/useGame';

export default function page() {
  const { createGame } = useGameActions();

  return (
    <EditingGame mode="create" Mutation={createGame} />
  )
}
