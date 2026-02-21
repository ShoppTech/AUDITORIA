import PresentationPanel from "./PresentationPanel";
import PresentationManage from "./PresentationManage";

interface PresentationModuleProps {
  subModule?: string;
}

const PresentationModule = ({ subModule = "painel" }: PresentationModuleProps) => {
  if (subModule === "gerenciar") return <PresentationManage />;
  return <PresentationPanel />;
};

export default PresentationModule;
