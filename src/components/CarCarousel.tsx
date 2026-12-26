import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { type Car, getCarName, MAX_CARS } from "../utils/cars";
import EditCarDialog from "./EditCarDialog";

/** Without a scroll event for this long, the swipe has come to rest. */
export const SCROLL_REST_MS = 120;

interface CarCarouselProps {
  cars: Car[];
  /** The card in view: a car, or the add card after the last one. */
  shownIndex: number;
  onShow: (index: number) => void;
  onAdd: () => void;
  onRename: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  renderCar: (car: Car, onEdit: () => void) => React.ReactNode;
}

const getCenter = (element: HTMLElement) => element.offsetLeft + element.offsetWidth / 2;

/** How far each card is from the middle of the scroller. */
const getDistances = (scroller: HTMLElement): number[] => {
  const center = scroller.scrollLeft + getCenter(scroller);

  return [...scroller.children].map((card) => Math.abs(getCenter(card as HTMLElement) - center));
};

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The cars as cards to swipe between, with a card that adds a car at the right end. */
const CarCarousel: React.FC<CarCarouselProps> = ({
  cars,
  shownIndex,
  onShow,
  onAdd,
  onRename,
  onDelete,
  renderCar,
}) => {
  const { t } = useLanguage();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scrollRestTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isSmoothScroll = useRef(false);
  /** Until the scrolling that this component started has come to rest. */
  const isOwnScroll = useRef(false);
  const shouldFocusCard = useRef(false);
  /** For the timer, which can outlast the render that started it. */
  const shownIndexRef = useRef(shownIndex);
  const [editedCarId, setEditedCarId] = useState<number | null>(null);
  const editedCar = cars.find((car) => car.id === editedCarId);
  const addCardIndex = cars.length;
  const isFull = cars.length >= MAX_CARS;
  const addCardLabel = isFull ? t.carLimitReached : t.addCar;

  const scrollToCard = (index: number, behavior: ScrollBehavior) => {
    const scroller = scrollerRef.current!;

    isOwnScroll.current = true;
    scroller.scrollTo({
      left: getCenter(scroller.children[index] as HTMLElement) - getCenter(scroller),
      behavior,
    });
  };

  // Also after adding and deleting, when the same index can stand for another card
  useLayoutEffect(() => {
    shownIndexRef.current = shownIndex;
    scrollToCard(
      shownIndex,
      isSmoothScroll.current && !prefersReducedMotion() ? "smooth" : "instant"
    );
    isSmoothScroll.current = false;

    if (shouldFocusCard.current) {
      scrollerRef
        .current!.children[shownIndex].querySelector<HTMLElement>(".edit-car-button")!
        .focus({ preventScroll: true });
      shouldFocusCard.current = false;
    }
  }, [cars.length, shownIndex]);

  useEffect(() => () => clearTimeout(scrollRestTimer.current), []);

  const handleScrollRest = () => {
    const distances = getDistances(scrollerRef.current!);

    if (!isOwnScroll.current) {
      onShow(distances.indexOf(Math.min(...distances)));
    } else if (distances[shownIndexRef.current] <= 1) {
      isOwnScroll.current = false;
    } else {
      // Adding or deleting a card can make the browser follow another one, or
      // end a smooth scroll in the wrong place
      scrollToCard(shownIndexRef.current, "instant");
    }
  };

  // The card is chosen once the swipe rests, so that the results do not change halfway
  const handleScroll = () => {
    clearTimeout(scrollRestTimer.current);
    scrollRestTimer.current = setTimeout(handleScrollRest, SCROLL_REST_MS);
  };

  const handleUserScroll = () => {
    isOwnScroll.current = false;
  };

  const move = (step: number) => {
    const index = shownIndex + step;
    if (index < 0 || index > addCardIndex) return;

    isSmoothScroll.current = true;
    onShow(index);
  };

  const handleAdd = () => {
    shouldFocusCard.current = true;
    onAdd();
  };

  const handleDelete = (id: number) => {
    shouldFocusCard.current = true;
    setEditedCarId(null);
    onDelete(id);
  };

  return (
    <section className="car-carousel" aria-label={t.cars}>
      <div
        ref={scrollerRef}
        className="car-scroller"
        data-testid="car-scroller"
        onScroll={handleScroll}
        onTouchStart={handleUserScroll}
        onWheel={handleUserScroll}
      >
        {cars.map((car, index) => (
          <div key={car.id} className="car-slide" inert={index !== shownIndex}>
            {renderCar(car, () => setEditedCarId(car.id))}
          </div>
        ))}
        <div className="car-slide" inert={shownIndex !== addCardIndex}>
          {isFull ? (
            <p className="add-car-card">{t.carLimit(MAX_CARS)}</p>
          ) : (
            <button type="button" className="add-car-card" onClick={handleAdd}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {t.addCar}
            </button>
          )}
        </div>
      </div>
      <div className="car-nav">
        {/* Not "disabled", which would drop the keyboard focus at either end */}
        <button
          type="button"
          className="car-nav-button"
          aria-label={t.previousCar}
          aria-disabled={shownIndex === 0}
          onClick={() => move(-1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <div className="car-dots" aria-hidden="true">
          {cars.map((car, index) => (
            <span
              key={car.id}
              className={`car-dot${index === shownIndex ? " car-dot--active" : ""}`}
            />
          ))}
          {!isFull && (
            <svg
              className={shownIndex === addCardIndex ? "car-dots-add--active" : undefined}
              viewBox="0 0 24 24"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          )}
        </div>
        <button
          type="button"
          className="car-nav-button"
          aria-label={shownIndex < addCardIndex - 1 ? t.nextCar : addCardLabel}
          aria-disabled={shownIndex === addCardIndex}
          onClick={() => move(1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
        <span className="visually-hidden" role="status">
          {shownIndex < addCardIndex
            ? t.carPosition(getCarName(cars[shownIndex], t), shownIndex + 1, cars.length)
            : addCardLabel}
        </span>
      </div>
      {editedCar && (
        <EditCarDialog
          car={editedCar}
          cars={cars}
          onRename={(name) => onRename(editedCar.id, name)}
          onDelete={() => handleDelete(editedCar.id)}
          onClose={() => setEditedCarId(null)}
        />
      )}
    </section>
  );
};

export default CarCarousel;
