import {useGetLintingRules, useModifyLintingRules} from "../../utils/queries.tsx";
import {queryClient} from "../../App.tsx";
import {RulesCard} from "../common/RulesCard.tsx";

const LintingRulesList = () => {
  const {data, isLoading} = useGetLintingRules();
  const {mutateAsync, isLoading: isSaving} = useModifyLintingRules({
    onSuccess: () => queryClient.invalidateQueries('lintingRules')
  })

  return (
      <RulesCard
          title="Linteo"
          description="Lo que tu código tiene que cumplir. Al cambiarlas, tus snippets se vuelven a revisar."
          rules={data}
          isLoading={isLoading}
          isSaving={isSaving}
          onSave={rules => mutateAsync(rules)}
      />
  );
};

export default LintingRulesList;
