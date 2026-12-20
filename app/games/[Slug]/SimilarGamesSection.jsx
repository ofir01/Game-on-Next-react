import Card from '../../Component/game/Card/Card.jsx';

export default function SimilarGamesSection({ similarGames }) {
    if (!similarGames?.length) return null;
    return (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {similarGames.map(sg => (
                    <Card
                        key={sg.id}
                        game={sg}
                        variant="compact"
                    />
                ))}
            </div>
    );
};