

// פונקציה שמנרמלת את הנתונים למבנה אחיד ושטוח
export const formatGameCard = (game) => {
    // וידוא שאנחנו עובדים עם אובייקט נקי (מטפל גם ב-raw: true וגם ב-Sequelize instances)
    const g = typeof game.get === 'function' ? game.get({ plain: true }) : game;


    return {
        id: g.id,
        title: g.title,
        description: g.description || "",
        imageUrl: g.imageUrl,
        gameUrl: g.gameUrl || `/games/${g.id}`,
        price: g.price ? parseFloat(g.price) : 0,
        status: g.status || 'Unknown',
        finalPrice: g.finalPrice !== undefined ? parseFloat(g.finalPrice) : parseFloat(g.price || 0),
        isOnSale: g.isOnSale || false,
        discountPercentage: g.discountPercentage || 0,
        playCount: g.stats?.playCount || g['stats.playCount'] || 0,// שליפת הנתונים הפנימיים החוצה (Flattening)
        avgRating: g.avgrating ? parseFloat(g.avgrating).toFixed(1) : "0.0",
        categories: g.categories ? g.categories.map(cat => cat.name) : [],
        categoryIds: g.categories ? g.categories.map(cat => cat.id) : [],
        releaseDate: g.releaseDate || null,
        updatedAt: g.updatedAt || null,
        imagesGallery:game.images?.map(i => i.url) || [],
    };
};

