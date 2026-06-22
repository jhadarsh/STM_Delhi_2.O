import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  Plus,
  X,
  ThumbsUp,
  Trash2,
  MapPin,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";

const API_BASE = "http://localhost:8080/api/complaints";

const CATEGORIES = [
  "Traffic Jam",
  "Potholes",
  "Water Logging",
  "Broken Signals",
  "Encroachment",
  "Others",
];

const STATUS_STYLES = {
  Pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  "In Progress": "bg-blue-100 text-blue-700 border-blue-200",
  Resolved: "bg-green-100 text-green-700 border-green-200",
};

const Reporting = () => {
  const { token, isAuthenticated, user } = useAuth();

  const [activeTab, setActiveTab] = useState("all"); // "all" | "mine"
  const [allComplaints, setAllComplaints] = useState([]);
  const [myComplaints, setMyComplaints] = useState([]);

  const [loadingAll, setLoadingAll] = useState(true);
  const [loadingMine, setLoadingMine] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [upvotingIds, setUpvotingIds] = useState(new Set());
  const [deletingIds, setDeletingIds] = useState(new Set());

  const [error, setError] = useState("");

  // Track which complaint IDs the current user has upvoted (local state)
  const [upvotedIds, setUpvotedIds] = useState(new Set());

  const fetchAllComplaints = async () => {
    setLoadingAll(true);
    try {
      const res = await fetch(`${API_BASE}/all`);
      const data = await res.json();
      if (data.success) {
        setAllComplaints(data.complaints || []);
      }
    } catch (err) {
      setError("Failed to load complaints.");
    } finally {
      setLoadingAll(false);
    }
  };

  const fetchMyComplaints = async () => {
    if (!token) {
      setLoadingMine(false);
      return;
    }
    setLoadingMine(true);
    try {
      const res = await fetch(`${API_BASE}/user/my-complaints`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setMyComplaints(data.complaints || []);
      }
    } catch (err) {
      setError("Failed to load your complaints.");
    } finally {
      setLoadingMine(false);
    }
  };

  useEffect(() => {
    fetchAllComplaints();
    fetchMyComplaints();
  }, [token]);

  const handleUpvoteToggle = async (id) => {
    if (!isAuthenticated) {
      setError("Please login to upvote complaints.");
      return;
    }

    setUpvotingIds((prev) => new Set(prev).add(id));
    const alreadyUpvoted = upvotedIds.has(id);
    const endpoint = alreadyUpvoted ? "remove-upvote" : "upvote";

    try {
      const res = await fetch(`${API_BASE}/${endpoint}/${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (data.success) {
        // Update upvote count in whichever list contains this complaint
        const updateList = (list) =>
          list.map((c) =>
            c._id === id ? { ...c, upvotes: data.upvotes } : c
          );

        setAllComplaints((prev) => updateList(prev));
        setMyComplaints((prev) => updateList(prev));

        setUpvotedIds((prev) => {
          const next = new Set(prev);
          if (alreadyUpvoted) {
            next.delete(id);
          } else {
            next.add(id);
          }
          return next;
        });
      } else {
        // e.g. "Already upvoted" - sync local state to match
        if (data.message === "Already upvoted") {
          setUpvotedIds((prev) => new Set(prev).add(id));
        }
        setError(data.message || "Could not update upvote.");
      }
    } catch (err) {
      setError("Something went wrong while upvoting.");
    } finally {
      setUpvotingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this complaint?")) {
      return;
    }

    setDeletingIds((prev) => new Set(prev).add(id));

    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (data.success) {
        setMyComplaints((prev) => prev.filter((c) => c._id !== id));
        setAllComplaints((prev) => prev.filter((c) => c._id !== id));
      } else {
        setError(data.message || "Could not delete complaint.");
      }
    } catch (err) {
      setError("Something went wrong while deleting.");
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleComplaintPosted = (newComplaint) => {
    // Refresh both lists to reflect the new complaint
    fetchAllComplaints();
    fetchMyComplaints();
    setIsModalOpen(false);
  };

  const displayedComplaints = activeTab === "all" ? allComplaints : myComplaints;
  const isLoading = activeTab === "all" ? loadingAll : loadingMine;

  return (
    <div className="min-h-screen bg-section px-4 sm:px-6 pt-32 pb-16 lg:px-8 relative overflow-hidden">
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse" />

      <div className="max-w-5xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold text-text-primary mb-3">
            Report a <span className="text-primary">Complaint</span>
          </h1>
          <p className="text-text-secondary text-lg max-w-2xl mx-auto">
            Report civic issues, track their status, and upvote complaints
            that matter to you.
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm text-center flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              className="text-red-500 hover:text-red-700"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Tabs + Post button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2 bg-surface border border-primary/10 rounded-full p-1.5">
            <button
              onClick={() => setActiveTab("all")}
              className={`
                px-6 py-2.5 rounded-full text-sm font-medium
                font-sans uppercase tracking-wider
                transition-all duration-300
                ${
                  activeTab === "all"
                    ? "bg-primary text-white shadow-[0_5px_15px_rgba(217,93,3,0.25)]"
                    : "text-text-secondary hover:text-primary"
                }
              `}
            >
              All Complaints
            </button>
            <button
              onClick={() => setActiveTab("mine")}
              className={`
                px-6 py-2.5 rounded-full text-sm font-medium
                font-sans uppercase tracking-wider
                transition-all duration-300
                ${
                  activeTab === "mine"
                    ? "bg-primary text-white shadow-[0_5px_15px_rgba(217,93,3,0.25)]"
                    : "text-text-secondary hover:text-primary"
                }
              `}
            >
              My Complaints
            </button>
          </div>

          <button
            onClick={() => {
              if (!isAuthenticated) {
                setError("Please login to post a complaint.");
                return;
              }
              setIsModalOpen(true);
            }}
            className="
              flex items-center gap-2
              font-sans font-medium
              bg-primary hover:bg-primary-hover
              text-white px-6 py-3 rounded-full
              transition-all duration-300
              hover:scale-105 hover:shadow-[0_10px_30px_rgba(217,93,3,0.25)]
            "
          >
            <Plus size={18} />
            Post Complaint
          </button>
        </div>

        {/* Complaints List */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={32} className="text-primary animate-spin" />
          </div>
        ) : displayedComplaints.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-text-secondary text-lg">
              {activeTab === "all"
                ? "No complaints have been posted yet."
                : "You haven't posted any complaints yet."}
            </p>
          </div>
        ) : (
          <div className="grid gap-5">
            {displayedComplaints.map((complaint) => (
              <ComplaintCard
                key={complaint._id}
                complaint={complaint}
                isMine={activeTab === "mine"}
                isUpvoted={upvotedIds.has(complaint._id)}
                isUpvoting={upvotingIds.has(complaint._id)}
                isDeleting={deletingIds.has(complaint._id)}
                onUpvote={() => handleUpvoteToggle(complaint._id)}
                onDelete={() => handleDelete(complaint._id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Post Complaint Modal */}
      {isModalOpen && (
        <PostComplaintModal
          token={token}
          onClose={() => setIsModalOpen(false)}
          onPosted={handleComplaintPosted}
        />
      )}
    </div>
  );
};

/* ---------------- Complaint Card ---------------- */

const ComplaintCard = ({
  complaint,
  isMine,
  isUpvoted,
  isUpvoting,
  isDeleting,
  onUpvote,
  onDelete,
}) => {
  const {
    category,
    description,
    location,
    status,
    upvotes,
    images,
    createdAt,
  } = complaint;

  const imageUrl = Array.isArray(images) ? images[0] : images;

  return (
    <div className="bg-surface border border-primary/10 rounded-2xl p-5 sm:p-6 shadow-[0_10px_25px_rgba(217,93,3,0.06)] transition-all duration-300 hover:shadow-[0_15px_35px_rgba(217,93,3,0.12)]">
      <div className="flex flex-col sm:flex-row gap-5">
        {/* Image */}
        {imageUrl && (
          <div className="w-full sm:w-40 h-40 sm:h-32 rounded-xl overflow-hidden border border-primary/10 flex-shrink-0 bg-bg">
            <img
              src={imageUrl}
              alt={category}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="font-sans uppercase tracking-wider text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full">
              {category}
            </span>
            <span
              className={`font-sans uppercase tracking-wider text-xs font-semibold px-3 py-1 rounded-full border ${
                STATUS_STYLES[status] ||
                "bg-gray-100 text-gray-700 border-gray-200"
              }`}
            >
              {status}
            </span>
          </div>

          <p className="text-text-primary mb-2 leading-relaxed">
            {description}
          </p>

          {location && (
            <div className="flex items-center gap-1.5 text-text-secondary text-sm mb-3">
              <MapPin size={14} className="text-primary flex-shrink-0" />
              <span className="truncate">{location}</span>
            </div>
          )}

          {createdAt && (
            <p className="text-xs text-text-secondary/70 mb-3">
              {new Date(createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={onUpvote}
              disabled={isUpvoting}
              className={`
                flex items-center gap-2
                px-4 py-2 rounded-full text-sm font-medium
                border transition-all duration-300
                disabled:opacity-60 disabled:cursor-not-allowed
                ${
                  isUpvoted
                    ? "bg-primary text-white border-primary"
                    : "bg-bg text-text-secondary border-primary/10 hover:border-primary hover:text-primary"
                }
              `}
            >
              {isUpvoting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <ThumbsUp size={16} />
              )}
              {upvotes ?? 0}
            </button>

            {isMine && (
              <button
                onClick={onDelete}
                disabled={isDeleting}
                className="
                  flex items-center gap-2
                  px-4 py-2 rounded-full text-sm font-medium
                  border border-red-200 text-red-500
                  hover:bg-red-50
                  transition-all duration-300
                  disabled:opacity-60 disabled:cursor-not-allowed
                "
              >
                {isDeleting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Post Complaint Modal ---------------- */

const PostComplaintModal = ({ token, onClose, onPosted }) => {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!description.trim()) {
      setError("Please describe the issue.");
      return;
    }
    if (!location.trim()) {
      setError("Please add a location.");
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("category", category);
      formData.append("description", description);
      formData.append("location", location);
      if (imageFile) {
        formData.append("images", imageFile);
      }

      const res = await fetch(`${API_BASE}/add`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        onPosted(data.complaint);
      } else {
        setError(data.message || "Could not post complaint.");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-lg bg-surface border border-primary/10 rounded-2xl shadow-[0_15px_35px_rgba(217,93,3,0.15)] p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-text-primary">
            Post a Complaint
          </h2>
          <button
            onClick={onClose}
            className="
              flex items-center justify-center
              w-9 h-9 rounded-full
              bg-bg border border-primary/10
              text-text-secondary
              hover:bg-primary hover:text-white
              transition-all duration-300
            "
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-bg border border-primary/10 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-300"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Describe the issue in detail..."
              className="w-full px-4 py-3 rounded-xl bg-bg border border-primary/10 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-300 resize-none"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">
              Location
            </label>
            <div className="relative">
              <MapPin
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-primary"
              />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Sector 62 Metro Station, Noida"
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-bg border border-primary/10 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-300"
              />
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">
              Photo (optional)
            </label>

            <label
              className="
                flex flex-col items-center justify-center gap-2
                w-full h-32
                rounded-xl border-2 border-dashed border-primary/20
                bg-bg cursor-pointer
                hover:border-primary hover:bg-primary/5
                transition-all duration-300
                overflow-hidden
              "
            >
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  <ImageIcon size={24} className="text-primary" />
                  <span className="text-sm text-text-secondary">
                    Click to upload an image
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="
              font-sans font-medium
              bg-primary hover:bg-primary-hover
              text-white px-6 py-3 rounded-full
              transition-all duration-300
              hover:scale-105 hover:shadow-[0_10px_30px_rgba(217,93,3,0.25)]
              disabled:opacity-60 disabled:hover:scale-100 disabled:cursor-not-allowed
              flex items-center justify-center gap-2
            "
          >
            {submitting && <Loader2 size={18} className="animate-spin" />}
            {submitting ? "Submitting..." : "Submit Complaint"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Reporting;