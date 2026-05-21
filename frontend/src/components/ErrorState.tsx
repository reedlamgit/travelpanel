type ErrorStateProps = {
  message: string;
};

export function ErrorState({ message }: ErrorStateProps) {
  return (
    <div className="rounded-[2rem] bg-rose-50 px-6 py-10 text-center shadow-glass">
      <h3 className="text-2xl font-bold text-rose-800">Unable to load travel recommendations</h3>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-rose-700">{message}</p>
    </div>
  );
}
