import { useState, useMemo } from "react";
import "./ReviewsDisplay.css";

const ReviewsDisplay = ({ reviews = [], providerName = "Provider" }) => {
  const [sortBy, setSortBy] = useState("recent");
  const [filterRating, setFilterRating] = useState(0); // 0 means all ratings

  // Calculate statistics
  const stats = useMemo(() => {
    if (reviews.length === 0) {
      return {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
      };
    }

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalRating = 0;

    reviews.forEach((review) => {
      const rating = review.rating || 1;
      distribution[rating]++;
      totalRating += rating;
    });

    return {
      averageRating: (totalRating / reviews.length).toFixed(1),
      totalReviews: reviews.length,
      ratingDistribution: distribution
    };
  }, [reviews]);

  // Filter and sort reviews
  const filteredReviews = useMemo(() => {
    let filtered = reviews;

    // Filter by rating
    if (filterRating > 0) {
      filtered = filtered.filter((r) => r.rating === filterRating);
    }

    // Sort
    const sorted = [...filtered];
    switch (sortBy) {
      case "rating-high":
        sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case "rating-low":
        sorted.sort((a, b) => (a.rating || 0) - (b.rating || 0));
        break;
      case "recent":
      default:
        sorted.sort(
          (a, b) =>
            new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );
        break;
    }

    return sorted;
  }, [reviews, sortBy, filterRating]);

  if (reviews.length === 0) {
    return (
      <div className="reviews-display">
        <div className="no-reviews-message">
          <div className="empty-icon">🌟</div>
          <h3>No Reviews Yet</h3>
          <p>Be the first to review {providerName}'s service!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="reviews-display">
      {/* Rating Summary */}
      <div className="rating-summary">
        <div className="overall-rating">
          <div className="big-rating">
            {stats.averageRating}
            <span className="out-of">/5</span>
          </div>
          <div className="rating-stars">
            {[...Array(5)].map((_, i) => (
              <span key={i} className={i < Math.round(stats.averageRating) ? "star filled" : "star"}>
                ⭐
              </span>
            ))}
          </div>
          <p className="review-count">Based on {stats.totalReviews} reviews</p>
        </div>

        {/* Rating Distribution */}
        <div className="rating-distribution">
          {[5, 4, 3, 2, 1].map((rating) => (
            <div key={rating} className="rating-bar-row">
              <label>{rating} ⭐</label>
              <div className="rating-bar">
                <div
                  className="rating-bar-fill"
                  style={{
                    width: `${(stats.ratingDistribution[rating] / stats.totalReviews) * 100}%`
                  }}
                />
              </div>
              <span className="rating-count">
                {stats.ratingDistribution[rating]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Filters and Sort */}
      <div className="reviews-controls">
        <div className="filter-group">
          <label>Filter by Rating:</label>
          <select value={filterRating} onChange={(e) => setFilterRating(Number(e.target.value))}>
            <option value={0}>All Ratings</option>
            <option value={5}>⭐⭐⭐⭐⭐ 5 Stars</option>
            <option value={4}>⭐⭐⭐⭐ 4 Stars</option>
            <option value={3}>⭐⭐⭐ 3 Stars</option>
            <option value={2}>⭐⭐ 2 Stars</option>
            <option value={1}>⭐ 1 Star</option>
          </select>
        </div>

        <div className="sort-group">
          <label>Sort by:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="recent">Most Recent</option>
            <option value="rating-high">Highest Rating</option>
            <option value="rating-low">Lowest Rating</option>
          </select>
        </div>
      </div>

      {/* Reviews Count After Filter */}
      {filteredReviews.length === 0 ? (
        <div className="no-reviews-filtered">
          <p>No reviews found for the selected filter</p>
        </div>
      ) : (
        <>
          <p className="filtered-count">
            Showing {filteredReviews.length} of {stats.totalReviews} reviews
          </p>

          {/* Reviews List */}
          <div className="reviews-list">
            {filteredReviews.map((review) => (
              <div key={review._id} className="review-card">
                <div className="review-header">
                  <div className="reviewer-info">
                    <div className="reviewer-avatar">
                      {(
                        review.customerName ||
                        review.customer?.name ||
                        "A"
                      )
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                    <div className="reviewer-details">
                      <h4>
                        {review.customerName || review.customer?.name || "Anonymous"}
                      </h4>
                      {review.service && (
                        <p className="service-name">
                          for <strong>{review.service.title || "Service"}</strong>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="review-meta">
                    <div className="review-rating">
                      {[...Array(5)].map((_, i) => (
                        <span
                          key={i}
                          className={i < (review.rating || 0) ? "star filled" : "star"}
                        >
                          ⭐
                        </span>
                      ))}
                      <span className="rating-number">{review.rating}/5</span>
                    </div>
                    <time className="review-date">
                      {review.createdAt
                        ? new Date(review.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric"
                          })
                        : "Recently"}
                    </time>
                  </div>
                </div>

                <div className="review-body">
                  <p className="review-comment">{review.comment}</p>
                </div>

                {/* Helpful buttons (optional) */}
                <div className="review-footer">
                  <button className="helpful-btn">👍 Helpful</button>
                  <button className="helpful-btn">👎 Not Helpful</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ReviewsDisplay;
