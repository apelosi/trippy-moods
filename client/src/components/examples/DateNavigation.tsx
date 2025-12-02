import DateNavigation from "../DateNavigation";

export default function DateNavigationExample() {
  return (
    <DateNavigation
      onPrevious={() => console.log("Previous day clicked")}
      onToday={() => console.log("Today clicked")}
      onNext={() => console.log("Next day clicked")}
      isPreviousDisabled={false}
      isNextDisabled={false}
    />
  );
}
