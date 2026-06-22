import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  Search,
  MapPin,
  X,
  Loader2,
  Car,
  IndianRupee,
  Clock,
  Calendar,
} from "lucide-react";

const PARKING_API = "http://localhost:8080/api/parking";
const BOOKING_API = "http://localhost:8080/api/parking-Booking";

// Available time slot options (start times); end time auto = start + 2hrs by default but user can pick
const TIME_SLOTS = [
  "06:00 AM", "08:00 AM", "10:00 AM", "12:00 PM",
  "02:00 PM", "04:00 PM", "06:00 PM", "08:00 PM", "10:00 PM",
];

const Slots = () => {
  const { token, isAuthenticated } = useAuth();

  const [parkings, setParkings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedParking, setSelectedParking] = useState(null);
  const [error, setError] = useState("");

  const fetchParkings = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${PARKING_API}/all`);
      const data = await res.json();
      if (data.success) {
        setParkings(data.parkings || []);
      }
    } catch (err) {
      setError("Failed to load parking slots.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParkings();
  }, []);

  const filteredParkings = useMemo(() => {
    if (!searchTerm.trim()) return parkings;
    const term = searchTerm.toLowerCase();
    return parkings.filter(
      (p) =>
        p.name?.toLowerCase().includes(term) ||
        p.location?.toLowerCase().includes(term) ||
        p.landmark?.toLowerCase().includes(term)
    );
  }, [parkings, searchTerm]);

  return (
    <div className="min-h-screen bg-section px-4 sm:px-6 pt-32 pb-16 lg:px-8 relative overflow-hidden">
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold text-text-primary mb-3">
            Find <span className="text-primary">Parking Slots</span>
          </h1>
          <p className="text-text-secondary text-lg max-w-2xl mx-auto">
            Browse available parking spaces near you and book a slot in
            seconds.
          </p>
        </div>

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

        {/* Layout: 70/30 */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
          {/* Left 70% - All Parking */}
          <div className="lg:col-span-7">
            {loading ? (
              <div className="flex justify-center py-20">
                <Loader2 size={32} className="text-primary animate-spin" />
              </div>
            ) : filteredParkings.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-text-secondary text-lg">
                  No parking spaces found.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-5">
                {filteredParkings.map((parking) => (
                  <ParkingCard
                    key={parking._id}
                    parking={parking}
                    onClick={() => setSelectedParking(parking)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right 30% - Search */}
          <div className="lg:col-span-3">
            <div className="bg-surface border border-primary/10 rounded-2xl p-5 sticky top-28">
              <h3 className="text-lg font-bold text-text-primary mb-4">
                Search Parking
              </h3>

              <div className="relative mb-5">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-primary"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name, location, landmark..."
                  className="w-full pl-12 pr-4 py-3 rounded-xl bg-bg border border-primary/10 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-300"
                />
              </div>

              <div className="text-sm text-text-secondary">
                <p className="mb-2">
                  <span className="font-semibold text-text-primary">
                    {filteredParkings.length}
                  </span>{" "}
                  parking space{filteredParkings.length !== 1 ? "s" : ""} found
                </p>
                <p className="text-text-secondary/70">
                  Click on any parking card to view details and book a slot.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Details + Booking Modal */}
      {selectedParking && (
        <ParkingDetailsModal
          parking={selectedParking}
          token={token}
          isAuthenticated={isAuthenticated}
          onClose={() => setSelectedParking(null)}
          onBooked={() => {
            setSelectedParking(null);
            fetchParkings();
          }}
        />
      )}
    </div>
  );
};

/* ---------------- Parking Card ---------------- */

const ParkingCard = ({ parking, onClick }) => {
  const {
    name,
    location,
    landmark,
    slotPrice,
    availableSlots,
    totalSlots,
    images,
  } = parking;

  const imageUrl = Array.isArray(images) ? images[0] : images;
  const isFull = availableSlots <= 0;

  return (
    <div
      onClick={onClick}
      className="
        bg-surface border border-primary/10 rounded-2xl overflow-hidden
        shadow-[0_10px_25px_rgba(217,93,3,0.06)]
        cursor-pointer
        transition-all duration-300
        hover:shadow-[0_15px_35px_rgba(217,93,3,0.15)]
        hover:-translate-y-1
      "
    >
      {/* Image */}
      <div className="w-full h-40 bg-bg overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Car size={40} className="text-primary/30" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="text-lg font-bold text-text-primary mb-1 truncate">
          {name}
        </h3>

        <div className="flex items-start gap-1.5 text-text-secondary text-sm mb-3">
          <MapPin size={14} className="text-primary flex-shrink-0 mt-0.5" />
          <span className="line-clamp-1">
            {location}
            {landmark ? ` · ${landmark}` : ""}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-text-primary font-semibold">
            <IndianRupee size={15} className="text-primary" />
            {slotPrice}
            <span className="text-xs text-text-secondary font-normal">
              /hr
            </span>
          </div>

          <span
            className={`
              text-xs font-semibold px-3 py-1 rounded-full border
              ${
                isFull
                  ? "bg-red-50 text-red-600 border-red-200"
                  : "bg-green-50 text-green-700 border-green-200"
              }
            `}
          >
            {isFull ? "Full" : `${availableSlots}/${totalSlots} available`}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Details + Booking Modal ---------------- */

const ParkingDetailsModal = ({
  parking,
  token,
  isAuthenticated,
  onClose,
  onBooked,
}) => {
  const {
    _id,
    name,
    description,
    location,
    landmark,
    slotPrice,
    availableSlots,
    totalSlots,
    images,
  } = parking;

  const imageUrl = Array.isArray(images) ? images[0] : images;
  const isFull = availableSlots <= 0;

  const [showBookingForm, setShowBookingForm] = useState(false);

  const [vehicleNumber, setVehicleNumber] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];

  const handleBook = async (e) => {
    e.preventDefault();
    setError("");

    if (!isAuthenticated) {
      setError("Please login to book a parking slot.");
      return;
    }
    if (!vehicleNumber.trim()) {
      setError("Please enter your vehicle number.");
      return;
    }
    if (!bookingDate) {
      setError("Please select a booking date.");
      return;
    }
    if (!startTime || !endTime) {
      setError("Please select start and end time.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`${BOOKING_API}/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          parkingId: _id,
          vehicleNumber: vehicleNumber.toUpperCase(),
          bookingDate,
          startTime,
          endTime,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess("Parking booked successfully!");
        setTimeout(() => {
          onBooked();
        }, 1200);
      } else {
        setError(data.message || "Could not book parking. Please try again.");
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
      <div className="relative z-10 w-full max-w-2xl bg-surface border border-primary/10 rounded-2xl shadow-[0_15px_35px_rgba(217,93,3,0.15)] overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Image header */}
        <div className="relative w-full h-48 sm:h-56 bg-bg">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Car size={56} className="text-primary/30" />
            </div>
          )}

          <button
            onClick={onClose}
            className="
              absolute top-4 right-4
              flex items-center justify-center
              w-9 h-9 rounded-full
              bg-surface/90 backdrop-blur
              text-text-secondary
              hover:bg-primary hover:text-white
              transition-all duration-300
            "
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* Title + status */}
          <div className="flex items-start justify-between gap-4 mb-3">
            <h2 className="text-2xl font-bold text-text-primary">{name}</h2>
            <span
              className={`
                text-xs font-semibold px-3 py-1.5 rounded-full border whitespace-nowrap
                ${
                  isFull
                    ? "bg-red-50 text-red-600 border-red-200"
                    : "bg-green-50 text-green-700 border-green-200"
                }
              `}
            >
              {isFull ? "Full" : `${availableSlots}/${totalSlots} available`}
            </span>
          </div>

          {/* Location */}
          <div className="flex items-start gap-1.5 text-text-secondary text-sm mb-4">
            <MapPin size={16} className="text-primary flex-shrink-0 mt-0.5" />
            <span>
              {location}
              {landmark ? ` · Near ${landmark}` : ""}
            </span>
          </div>

          {/* Description */}
          {description && (
            <p className="text-text-primary leading-relaxed mb-4">
              {description}
            </p>
          )}

          {/* Price */}
          <div className="flex items-center gap-1 text-xl font-bold text-text-primary mb-6">
            <IndianRupee size={20} className="text-primary" />
            {slotPrice}
            <span className="text-sm text-text-secondary font-normal">
              / hour
            </span>
          </div>

          {/* Status messages */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm text-center">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm text-center">
              {success}
            </div>
          )}

          {/* Book button / Form */}
          {!showBookingForm ? (
            <button
              onClick={() => {
                if (!isAuthenticated) {
                  setError("Please login to book a parking slot.");
                  return;
                }
                if (isFull) {
                  setError("This parking is currently full.");
                  return;
                }
                setShowBookingForm(true);
              }}
              disabled={isFull}
              className="
                w-full
                font-sans font-medium
                bg-primary hover:bg-primary-hover
                text-white px-6 py-3 rounded-full
                transition-all duration-300
                hover:scale-[1.02] hover:shadow-[0_10px_30px_rgba(217,93,3,0.25)]
                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
              "
            >
              {isFull ? "Slots Full" : "Book This Slot"}
            </button>
          ) : (
            <form onSubmit={handleBook} className="flex flex-col gap-5 border-t border-primary/10 pt-6">
              {/* Vehicle Number */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  Vehicle Number
                </label>
                <div className="relative">
                  <Car
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-primary"
                  />
                  <input
                    type="text"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    placeholder="DL01AB1234"
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-bg border border-primary/10 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-300 uppercase"
                  />
                </div>
              </div>

              {/* Booking Date */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  Booking Date
                </label>
                <div className="relative">
                  <Calendar
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-primary"
                  />
                  <input
                    type="date"
                    value={bookingDate}
                    min={todayStr}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-bg border border-primary/10 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-300"
                  />
                </div>
              </div>

              {/* Start Time */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  <Clock size={14} className="inline mr-1.5 -mt-0.5 text-primary" />
                  Start Time
                </label>
                <div className="flex flex-wrap gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={`start-${slot}`}
                      type="button"
                      onClick={() => setStartTime(slot)}
                      className={`
                        px-4 py-2 rounded-full text-sm font-medium border
                        transition-all duration-300
                        ${
                          startTime === slot
                            ? "bg-primary text-white border-primary"
                            : "bg-bg text-text-secondary border-primary/10 hover:border-primary hover:text-primary"
                        }
                      `}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* End Time */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  <Clock size={14} className="inline mr-1.5 -mt-0.5 text-primary" />
                  End Time
                </label>
                <div className="flex flex-wrap gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={`end-${slot}`}
                      type="button"
                      onClick={() => setEndTime(slot)}
                      className={`
                        px-4 py-2 rounded-full text-sm font-medium border
                        transition-all duration-300
                        ${
                          endTime === slot
                            ? "bg-primary text-white border-primary"
                            : "bg-bg text-text-secondary border-primary/10 hover:border-primary hover:text-primary"
                        }
                      `}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowBookingForm(false)}
                  className="
                    flex-1
                    font-sans font-medium
                    bg-bg border border-primary/10
                    text-text-secondary px-6 py-3 rounded-full
                    transition-all duration-300
                    hover:border-primary hover:text-primary
                  "
                >
                  Back
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="
                    flex-1
                    font-sans font-medium
                    bg-primary hover:bg-primary-hover
                    text-white px-6 py-3 rounded-full
                    transition-all duration-300
                    hover:scale-[1.02] hover:shadow-[0_10px_30px_rgba(217,93,3,0.25)]
                    disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100
                    flex items-center justify-center gap-2
                  "
                >
                  {submitting && <Loader2 size={18} className="animate-spin" />}
                  {submitting ? "Booking..." : "Confirm Booking"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Slots;