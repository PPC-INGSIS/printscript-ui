import {useGetFormatRules, useModifyFormatRules} from "../../utils/queries.tsx";
import {queryClient} from "../../App.tsx";
import {RulesCard} from "../common/RulesCard.tsx";

const FormattingRulesList = () => {
  const {data, isLoading} = useGetFormatRules();
  const {mutateAsync, isLoading: isSaving} = useModifyFormatRules({
    onSuccess: () => queryClient.invalidateQueries('formatRules')
  })

  return (
      <RulesCard
          title="Formato"
          description="Cómo se reescribe tu código al guardarlo. Al cambiarlas, tus snippets se vuelven a formatear."
          rules={data}
          isLoading={isLoading}
          isSaving={isSaving}
          onSave={rules => mutateAsync(rules)}
      />
  );
};

export default FormattingRulesList;
